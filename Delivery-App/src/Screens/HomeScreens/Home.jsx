import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Header from '../../Components/Home/Hero';
import Features from '../../Components/Home/Dashboard';
import Transactions from '../../Components/transaction';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Home() {
  return (
    <SafeAreaView style={styles.screen}>
      <Header />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Features />
        <Transactions />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: '#fff',
  },
  scrollContent: { 
    paddingHorizontal: 12
  },
});
