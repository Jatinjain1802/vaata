import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  PermissionsAndroid,
  Platform,
  Modal,
  Dimensions,
  Animated,
  Easing,
  Linking,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import FeatherIcon from 'react-native-vector-icons/Feather';
import MaterialIcon from 'react-native-vector-icons/MaterialIcons';
import { launchImageLibrary } from 'react-native-image-picker';
import { getUserInfo } from '../../utils/getUserInfo';
import { useTranslation } from 'react-i18next';
import LogoutConfirmationModal from '../Common/LogoutConfirmationModal';
import CustomAlert from '../Common/CustomAlert';
import { API, BASE_URL } from '../../Config/api';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ActivityIndicator } from 'react-native';

const { height } = Dimensions.get('window');

const ProfileScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const [selectedImage, setSelectedImage] = useState(null);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authToken, setAuthToken] = useState(null);
  const [showImageOptions, setShowImageOptions] = useState(false);
  const [user, setUser] = useState({
    id: 'EM0002',
    name: 'Guest',
    email: 'guest@example.com',
    role: 'Visitor',
  });

  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
    onConfirm: null,
    confirmText: 'OK',
    cancelText: 'Cancel',
  });

  const showAlert = (
    title,
    message,
    type = 'info',
    onConfirm = null,
    cancelText = 'Cancel',
    confirmText = 'OK',
  ) => {
    setAlertConfig({
      visible: true,
      title,
      message,
      type,
      onConfirm,
      cancelText,
      confirmText,
    });
  };

  const closeAlert = () => {
    setAlertConfig(prev => ({ ...prev, visible: false }));
  };

  const handleAlertConfirm = () => {
    if (alertConfig.onConfirm) {
      alertConfig.onConfirm();
    }
    closeAlert();
  };

  // Permission request with rationale & fallback
  const requestPermission = async () => {
    if (Platform.OS !== 'android') return true;

    try {
      let permission;

      if (Platform.Version >= 33) {
        // Android 13+ requires READ_MEDIA_IMAGES
        permission = PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES;
      } else {
        permission = PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;
      }

      const hasPermission = await PermissionsAndroid.check(permission);

      if (hasPermission) return true;

      // Show rationale if user previously denied
      const granted = await PermissionsAndroid.request(permission, {
        title: t('permissions.galleryTitle') || 'Gallery Access Required',
        message:
          t('permissions.galleryMessage') ||
          'This app needs access to your gallery to allow you to select photos.',
        buttonNeutral: t('permissions.askMeLater') || 'Ask Me Later',
        buttonNegative: t('common.cancel') || 'Cancel',
        buttonPositive: 'OK',
      });

      if (granted === PermissionsAndroid.RESULTS.GRANTED) {
        return true;
      } else if (granted === PermissionsAndroid.RESULTS.DENIED) {
        showAlert(
          t('permissions.deniedTitle') || 'Permission Denied',
          t('permissions.deniedMessage') ||
          'You denied gallery access. You can enable it from settings if needed.',
          'warning',
          () => Linking.openSettings(),
          t('common.cancel') || 'Cancel',
          t('permissions.openSettings') || 'Open Settings',
        );
        return false;
      } else if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
        showAlert(
          t('permissions.blockedTitle') || 'Permission Blocked',
          t('permissions.blockedMessage') ||
          'You have permanently denied gallery access. Please enable it from settings.',
          'warning',
          () => Linking.openSettings(),
          t('common.cancel') || 'Cancel',
          t('permissions.openSettings') || 'Open Settings',
        );
        return false;
      }

      return false;
    } catch (error) {
      console.error('Permission error:', error);
      return false;
    }
  };

  // Handle image picking
  const handleImagePick = async () => {
    setShowImageOptions(false);
    const hasPermission = await requestPermission();
    if (!hasPermission) return;

    launchImageLibrary(
      {
        mediaType: 'photo',
        maxWidth: 512,
        maxHeight: 512,
        quality: 0.8,
      },
      response => {
        if (response.didCancel) {
          console.log('User cancelled image picker');
        } else if (response.errorCode) {
          console.error('ImagePicker Error:', response.errorMessage);
          showAlert(
            t('common.error') || 'Error',
            response.errorMessage || 'Unknown error',
            'error',
          );
        } else if (response.assets && response.assets.length > 0) {
          const asset = response.assets[0];
          setSelectedImage(asset.uri);
          uploadProfileImage(asset);
        }
      },
    );
  };

  const uploadProfileImage = async asset => {
    if (!user.id) return;
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('profile_pic', {
        uri: asset.uri,
        type: asset.type || 'image/jpeg',
        name: asset.fileName || 'profile.jpg',
      });

      const token = await AsyncStorage.getItem('authToken');
      if (!token) {
        showAlert(
          t('common.error') || 'Error',
          t('profile.authError') || 'Authentication token missing',
          'error',
        );
        return;
      }

      const url = `${BASE_URL}/api/employees/details/update-profile-pic/${user.id}`;

      const response = await axios.put(url, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 200) {
        showAlert(
          t('common.success') || 'Success',
          t('profile.updateSuccess') || 'Profile picture updated successfully',
          'success',
        );
        if (response.data.profile_pic) {
          setSelectedImage(
            `${BASE_URL}/uploads/profile/${response.data.profile_pic}`,
          );
        }
      }
    } catch (error) {
      console.error('Upload error:', error);
      showAlert(
        t('common.error') || 'Error',
        t('profile.updateError') || 'Failed to upload profile picture',
        'error',
      );
    } finally {
      setLoading(false);
    }
  };

  const confirmDeleteImage = () => {
    setShowImageOptions(false);
    showAlert(
      t('profile.deleteTitle') || 'Delete Profile Picture',
      t('profile.deleteMessage') ||
      'Are you sure you want to delete your profile picture?',
      'warning',
      deleteProfileImage,
      t('common.cancel') || 'Cancel',
      t('common.delete') || 'Delete',
    );
  };

  const deleteProfileImage = async () => {
    if (!user.id) return;
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('authToken');
      if (!token) {
        showAlert(
          t('common.error') || 'Error',
          t('profile.authError') || 'Authentication token missing',
          'error',
        );
        return;
      }

      const url = `${BASE_URL}/api/employees/details/delete-profile-pic/${user.id}`;

      const response = await axios.delete(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 200) {
        showAlert(
          t('common.success') || 'Success',
          t('profile.deleteSuccess') || 'Profile picture deleted successfully',
          'success',
        );
        setSelectedImage(null);
      }
    } catch (error) {
      console.error('Delete error:', error);
      showAlert(
        t('common.error') || 'Error',
        t('profile.deleteError') || 'Failed to delete profile picture',
        'error',
      );
    } finally {
      setLoading(false);
    }
  };

  const slideAnim = useRef(new Animated.Value(height)).current;

  const fetchProfileDetails = async (id, token) => {
    try {
      const response = await axios.get(API.EMPLOYEE_DETAILS(id), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.data && response.data.profile_pic) {
        setSelectedImage(
          `${BASE_URL}/uploads/profile/${response.data.profile_pic}`,
        );
      }
    } catch (error) {
      console.log('Error fetching profile details', error);
    }
  };

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await getUserInfo();
        setUser(userData);
        const token = await AsyncStorage.getItem('authToken');
        setAuthToken(token);

        if (userData.id && token) {
          fetchProfileDetails(userData.id, token);
        }
      } catch (error) {
        console.log('Error fetching user data:', error);
      }
    };
    loadUser();
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 600,
      easing: Easing.out(Easing.exp),
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={[styles.container]}>
          <View style={[styles.imageContainer, { zIndex: 10 }]}>
            <View style={styles.avatarWrapper}>
              <Image
                source={
                  selectedImage
                    ? { uri: selectedImage }
                    : require('../../Images/profile.webp')
                }
                style={styles.profileImage}
              />
              <TouchableOpacity
                style={styles.editButton}
                onPress={() => setShowImageOptions(!showImageOptions)}
                activeOpacity={0.8}
                disabled={loading}>
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <FeatherIcon name="edit-2" size={16} color="white" />
                )}
              </TouchableOpacity>

              {/* Dropdown Menu */}
              {showImageOptions && (
                <>
                  <TouchableOpacity
                    style={styles.backdrop}
                    activeOpacity={1}
                    onPress={() => setShowImageOptions(false)}
                  />
                  <View style={styles.dropdownMenu}>
                    <TouchableOpacity
                      style={styles.menuItem}
                      onPress={handleImagePick}>
                      <FeatherIcon
                        name="image"
                        size={16}
                        color="#333"
                        style={styles.menuIcon}
                      />
                      <Text style={styles.menuText}>
                        {t('profile.changePhoto') || 'Change Photo'}
                      </Text>
                    </TouchableOpacity>
                    {selectedImage && (
                      <>
                        <View style={styles.menuDivider} />
                        <TouchableOpacity
                          style={styles.menuItem}
                          onPress={confirmDeleteImage}>
                          <FeatherIcon
                            name="trash-2"
                            size={16}
                            color="#FF4D4F"
                            style={styles.menuIcon}
                          />
                          <Text style={[styles.menuText, { color: '#FF4D4F' }]}>
                            {t('profile.removePhoto') || 'Remove Photo'}
                          </Text>
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                </>
              )}
            </View>
          </View>

          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.email}>{user.email}</Text>

          <View style={styles.optionList}>
            <Option
              icon="user"
              label={t('profile.editProfile')}
              onPress={() => navigation.navigate('Edit Profile')}
            />
            <Option
              icon="trending-up"
              label={t('profile.trackPerformance')}
              onPress={() => navigation.navigate('TrackPerformance')}
            />
            <Option
              icon="bell"
              label={t('profile.notification')}
              onPress={() => navigation.navigate('NotificationTwo')}
            />
            <Option
              icon="shield"
              label={t('profile.security')}
              onPress={() => navigation.navigate('Security')}
            />
            <Option
              icon="globe"
              label={t('profile.language')}
              rightText={t('mainTitle')}
              onPress={() => navigation.navigate('Language')}
            />
            <Option
              icon="lock"
              label={t('profile.privacyPolicy')}
              onPress={() => navigation.navigate('Privacy')}
            />

            <Option
              icon="help-circle"
              label={t('profile.HelpCenter')}
              onPress={() => navigation.navigate('HelpCenterScreen')}
            />

            <Option
              icon="alert-circle"
              label={t('profile.ReportAnIssue')}
              onPress={() => navigation.navigate('ReportAnIssue')}
            />



            <TouchableOpacity
              style={[styles.option, { borderColor: '#ddd' }]}
              onPress={() => setLogoutVisible(true)}>
              <View style={styles.optionLeft}>
                <MaterialIcon
                  name="logout"
                  size={20}
                  color="#f00"
                  style={styles.optionIcon}
                />
                <Text style={[styles.label, { color: '#f00' }]}>
                  {t('profile.logout')}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View >
      </ScrollView >

      <LogoutConfirmationModal
        visible={logoutVisible}
        onClose={() => setLogoutVisible(false)}
      />
      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={closeAlert}
        onConfirm={alertConfig.onConfirm ? handleAlertConfirm : undefined}
        confirmText={alertConfig.confirmText}
        cancelText={alertConfig.cancelText}
      />
    </View >
  );
};

const Option = ({ icon, label, rightText, onPress }) => (
  <TouchableOpacity
    style={[styles.option, { borderColor: '#ddd' }]}
    onPress={onPress}>
    <View style={styles.optionLeft}>
      <FeatherIcon
        name={icon}
        size={20}
        color="#000"
        style={styles.optionIcon}
      />
      <Text style={styles.label}>{label}</Text>
    </View>
    <View style={styles.optionRight}>
      {rightText && <Text style={styles.rightText}>{rightText}</Text>}
      <FeatherIcon name="chevron-right" size={20} color="#888" />
    </View>
  </TouchableOpacity>
);

export default ProfileScreen;

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  imageContainer: {
    alignItems: 'center',
    marginVertical: 20,
  },
  avatarWrapper: {
    position: 'relative',
    width: 104,
    height: 104,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: '#f0f0f0',
  },
  editButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#E06C0E',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    zIndex: 2,
  },
  // Duplicate editButton style removed
  dropdownMenu: {
    position: 'absolute',
    top: '105%',
    right: -20,
    backgroundColor: '#f9f9f9ff',
    borderRadius: 12,
    paddingVertical: 8,
    minWidth: 160,

    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    zIndex: 100,
    borderWidth: 1,
    borderColor: '#cecacaff',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  menuIcon: {
    marginRight: 10,
  },
  menuText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  menuDivider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginHorizontal: 10,
  },
  id: {
    textAlign: 'center',
  },
  roleBadge: {
    backgroundColor: '#FFF2E8',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'center',
    marginTop: 8,
  },
  roleText: {
    textAlign: 'center',
    fontSize: 12,
    color: '#E06C0E',
    fontWeight: '600',
  },
  name: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 4,
    color: '#000',
  },
  email: { fontSize: 14, textAlign: 'center', marginBottom: 20, color: '#888' },
  optionList: {},
  option: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
  },
  optionLeft: { flexDirection: 'row', alignItems: 'center' },
  optionIcon: { marginRight: 12 },
  label: { fontSize: 16, color: '#000' },
  rightText: { fontSize: 14, color: '#888' },
  optionRight: { flexDirection: 'row', alignItems: 'center', gap: 5 },

  backdrop: {
    position: 'absolute',
    top: -1000,
    left: -1000,
    width: 3000,
    height: 3000,
    zIndex: 99,
    backgroundColor: 'transparent',
  },
});
