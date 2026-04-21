import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

import en from '../locales/en.json';
import tm from '../locales/tm.json';
import hn from '../locales/hn.json';

const resources = {
  en: { translation: en },
  tm: { translation: tm },
  hn: { translation: hn },
};

const DEFAULT_LANG = 'en';

// AsyncStorage se last selected lang load karne ke liye function
const loadLanguage = async () => {
  try {
    const storedLang = await AsyncStorage.getItem('appLanguage');
    return storedLang || DEFAULT_LANG;
  } catch (error) {
    console.log('Error loading language:', error);
    return DEFAULT_LANG;
  }
};

// i18n initialization
(async () => {
  const initialLang = await loadLanguage();

  i18n
    .use(initReactI18next)
    .init({
      resources,
      lng: initialLang,
      fallbackLng: DEFAULT_LANG,
      interpolation: {
        escapeValue: false,
      },
    });
})();

export default i18n;
