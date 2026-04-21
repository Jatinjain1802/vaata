// hooks/useAttendanceCheck.js
import {useState, useEffect} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const checkDailyAttendance = () => {
  const [shouldShowPopup, setShouldShowPopup] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    checkIfShouldShowPopup();
  }, []);

  const checkIfShouldShowPopup = async () => {
    try {
      setIsChecking(true);

      // Get the last attendance date from AsyncStorage
      const lastAttendanceDate = await AsyncStorage.getItem(
        'lastAttendanceDate',
      );
      const today = new Date().toDateString();

      console.log('[ATTENDANCE CHECK]');
      console.log('Last Attendance Date:', lastAttendanceDate);
      console.log('Today:', today);
      console.log(
        'Should show popup?',
        !lastAttendanceDate || lastAttendanceDate !== today,
      );

      // Show popup if:
      // 1. No last attendance date stored, OR
      // 2. Last attendance date is not today
      if (!lastAttendanceDate || lastAttendanceDate !== today) {
        console.log('✅ SHOWING POPUP - First time today or no record');
        setShouldShowPopup(true);
      } else {
        console.log('NOT SHOWING POPUP - Already marked today');
        setShouldShowPopup(false);
      }
    } catch (error) {
      console.error('Error checking attendance status:', error);
      // On error, show popup to be safe
      setShouldShowPopup(true);
    } finally {
      setIsChecking(false);
      console.log('Checking complete');
    }
  };

  const hidePopup = () => {
    console.log('Hiding popup');
    setShouldShowPopup(false);
  };

  const resetAttendanceCheck = () => {
    // Call this if you want to manually trigger the popup again
    checkIfShouldShowPopup();
  };

  return {
    shouldShowPopup,
    isChecking,
    hidePopup,
    resetAttendanceCheck,
  };
};
