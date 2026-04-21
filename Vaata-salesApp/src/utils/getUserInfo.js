import AsyncStorage from '@react-native-async-storage/async-storage';
import { capitalizeWords } from './Capitalize';

/**
 * Fetches user info from AsyncStorage.
 * @returns {Promise<{name: string, email: string, role: string}>}
 */
export const getUserInfo = async () => {
  try {
    const [name, email, role ,id] = await Promise.all([
      AsyncStorage.getItem('userName'),
      AsyncStorage.getItem('userEmail'),
      AsyncStorage.getItem('userRole'),
      AsyncStorage.getItem('userId'),
    ]);

    return {
      name: name || 'N/A',
      email: email || 'N/A',
      role: capitalizeWords(role) || 'N/A',
      id: id || 'N/A'
    };
  } catch (error) {
    console.log('Error fetching user data:', error);
    return {
      name: 'N/A',
      email: 'N/A',
      role: 'N/A',
      id:'N/A'
    };
  }
};
