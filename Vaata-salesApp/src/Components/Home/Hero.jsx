import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { getUserInfo } from '../../utils/getUserInfo';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/Ionicons';
import { useDrawer } from '../../Context/DrawerContext';
import { useNotification } from '../../Context/NotificationContext';

export default function Header() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { openDrawer } = useDrawer();
  const { unreadCount } = useNotification();
  const [user, setUser] = useState({
    name: 'Guest',
    email: 'guest@example.com',
    role: 'Visitor',
  });

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await getUserInfo();
        if (userData) setUser(userData);
      } catch (error) {
        console.log('Error fetching user data:', error);
      }
    };
    loadUser();
  }, []);

  return (
    <View style={{ backgroundColor: '#fff' }}>
      <View style={styles.container}>
        {/* Left Section */}
        <View style={styles.leftSection}>
          <TouchableOpacity
            style={styles.textContainer}
            onPress={openDrawer}>
            <Image
              source={require('../../Images/Vaata_logo.webp')}
              style={styles.icon}
              resizeMode="contain"
            />
          </TouchableOpacity>
          <View style={styles.textContainer1}>
            <View style={styles.greetingRow}>
              <Text style={styles.greeting} numberOfLines={1}>
                {t('Hi')}, {user.name.split(' ')[0]}
              </Text>
            </View>
            <Text style={styles.email} numberOfLines={1} ellipsizeMode="tail">
              {user.email}
            </Text>
          </View>
        </View>

        {/* Right Section */}
        <View style={styles.containerRight}>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText} numberOfLines={1} ellipsizeMode="tail">
              {user.role}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.bell}
            onPress={() => navigation.navigate('NotificationTwo')}>
            <View>
              <Icon name="notifications-outline" size={22} />
              {unreadCount > 0 && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationText}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.bottomShadow} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 5,
    paddingHorizontal: 20,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
  },
  bottomShadow: {
    height: 1.5,
    backgroundColor: '#000',
    opacity: 0.1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.7,
    shadowRadius: 3,
    elevation: 2,
  },
  leftSection: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  icon: {
    width: 60,
    height: 50,
  },
  textContainer: {
    marginRight: 10,
    paddingRight: 10,
    borderRadius: 25,
    borderRightWidth: 3,
    borderRightColor: '#E06C0E',
  },
  textContainer1: {
    flex: 1,
    justifyContent: 'center',
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  greeting: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
  handIconCircle: {
    marginLeft: 6,
    backgroundColor: '#FFF2E8',
    borderRadius: 20,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  handEmoji: {
    fontSize: 14,
  },
  email: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  roleBadge: {
    backgroundColor: '#FFF2E8',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 50,
    maxWidth: 100,
  },
  roleText: {
    fontSize: 12,
    color: '#E06C0E',
    fontWeight: '600',
  },
  bell: {
    padding: 8,
    marginLeft: 2,
  },
  containerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  notificationBadge: {
    position: 'absolute',
    top: -4,
    right: -2,
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 2,
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  notificationText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: 'bold',
  },
});
