import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ActivityIndicator,
  BackHandler,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import Toast from 'react-native-toast-message';

import { useTranslation } from 'react-i18next';

export default function DeleteModal({
  visible,
  onClose,
  claimId,
  onDeleteSuccess,
  Api,
  message,
}) {
  const { t } = useTranslation();
  const displayMessage = message || t('deleteModal.confirmMessage');
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [updateModalVisible, setUpdateModalVisible] = useState(false);

  const handleDelete = async () => {
    setLoading(true);
    try {
      await axios.delete(Api);
      setLoading(false);
      onDeleteSuccess(claimId);
      Toast.show({
        type: 'success',
        text1: t('deleteModal.deletedSuccess'),
        position: 'top',
        visibilityTime: 3000,
        topOffset: 50,
      });

      onClose();
    } catch (error) {
      setLoading(false);
      console.error('Delete error:', error);
      Toast.show({
        type: 'error',
        text1: t('deleteModal.deleteFailed'),
        position: 'top',
        visibilityTime: 3000,
        topOffset: 50,
      });
    }
  };

  // Handle back button for all modals
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        // Priority order: nested modals first, then main delete modal
        if (modalVisible) {
          handleCloseModal();
          return true;
        }
        if (updateModalVisible) {
          setUpdateModalVisible(false);
          return true;
        }
        if (deleteModalVisible) {
          setDeleteModalVisible(false);
          return true;
        }
        // Handle the main delete modal itself
        if (visible) {
          onClose();
          return true;
        }
        return false;
      },
    );

    return () => backHandler.remove();
  }, [modalVisible, updateModalVisible, deleteModalVisible, visible, onClose]);

  const handleOpenModal = receiptUri => {
    setSelectedReceipt(receiptUri);
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setSelectedReceipt(null);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
      // onPress={onClose} // closes modal on outside touch
      >
        <TouchableOpacity activeOpacity={1} style={styles.modalContainer}>
          <Ionicons
            name="trash-outline"
            size={40}
            color="#F44336"
            style={{ marginBottom: 10 }}
          />
          <Text style={styles.heading}>{t('deleteModal.confirmTitle')}</Text>
          <Text style={styles.message}>
            {displayMessage}
          </Text>

          <View style={styles.buttonColumn}>
            <TouchableOpacity
              style={[styles.button, styles.deleteButton]}
              onPress={handleDelete}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.deleteText}>{t('deleteModal.delete')}</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={onClose}
              disabled={loading}>
              <Text style={styles.cancelText}>{t('deleteModal.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '80%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  heading: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  message: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    color: '#555',
  },
  buttonColumn: {
    width: '100%',
  },
  button: {
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
    width: '100%',
  },
  cancelButton: {
    backgroundColor: '#ccc',
  },
  cancelText: {
    color: '#333',
    fontWeight: 'bold',
  },
  deleteButton: {
    backgroundColor: '#F44336',
  },
  deleteText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});
