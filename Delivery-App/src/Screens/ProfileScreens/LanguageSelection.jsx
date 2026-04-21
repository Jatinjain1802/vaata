import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import i18n from '../../utils/i18n';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LanguageSelection = () => {
  const [selectedLanguage, setSelectedLanguage] = useState(i18n.language);

  const languages = [
    { label: 'English (US)', value: 'en' },
    { label: 'Tamil', value: 'tm' },
    { label: 'हिंदी', value: 'hn' },
  ];

  // Save language to AsyncStorage
  const saveLanguage = async (lang) => {
    try {
      await AsyncStorage.setItem('appLanguage', lang);
    } catch (error) {
      console.log('Error saving language:', error);
    }
  };

  const changeLang = (lang) => {
    setSelectedLanguage(lang);
    i18n.changeLanguage(lang);
    saveLanguage(lang);
  };

  // Load language from AsyncStorage when screen loads
  useEffect(() => {
    const loadLang = async () => {
      try {
        const storedLang = await AsyncStorage.getItem('appLanguage');
        if (storedLang) {
          setSelectedLanguage(storedLang);
          i18n.changeLanguage(storedLang);
        }
      } catch (error) {
        console.log('Error loading stored language:', error);
      }
    };
    loadLang();
  }, []);

  return (
    <View style={styles.container}>
      {languages.map((lang) => (
        <TouchableOpacity
          key={lang.value}
          style={styles.option}
          onPress={() => changeLang(lang.value)}
        >
          <Text>{lang.label}</Text>
          <View style={styles.radioOuter}>
            {selectedLanguage === lang.value && <View style={styles.radioInner} />}
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { padding: 20 },
  heading: { fontSize: 18, fontWeight: "bold", marginBottom: 20 },
  option: { 
    flexDirection: "row", 
    justifyContent: "space-between", 
    alignItems: "center", 
    marginVertical: 10 
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#E06C0E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#E06C0E',
  },
});

export default LanguageSelection;
