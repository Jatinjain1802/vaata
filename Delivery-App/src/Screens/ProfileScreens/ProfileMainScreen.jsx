import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import ProfileScreen from '../../Components/Profile/ProfileScreen';

export default function Profile({ navigation }) {
  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <ProfileScreen navigation={navigation} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContent: {
    paddingHorizontal: 16,
  },
});
