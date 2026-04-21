import React from 'react';
import { StyleSheet, View } from 'react-native';
import DayPlanScreen from '../../Components/DayPlan/dayplanscreen'


export default function DayPlan() {
  return (
    <View style={styles.screen}>
      <DayPlanScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
