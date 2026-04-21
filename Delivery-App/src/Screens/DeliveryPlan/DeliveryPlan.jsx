import React from 'react';
import { StyleSheet, View } from 'react-native';
import DeliveryPlanScreen from '../../Components/DeliveryPlan/DeliveryPlanScreen'


export default function DeliveryPlan() {
  return (
    <View style={styles.screen}>
      <DeliveryPlanScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
