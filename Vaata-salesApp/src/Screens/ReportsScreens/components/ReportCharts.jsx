import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { LineChart, BarChart, PieChart } from 'react-native-chart-kit';

const ReportCharts = ({
    chartData,
    chartWidth,
    screenWidth,
}) => {
    if (chartData.labels.length === 0) return null;

    return (
        <>
            <View style={styles.chartsContainer}>
                <Text style={styles.sectionTitle}>Amount Trend</Text>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={true}
                    contentContainerStyle={styles.chartScrollContent}
                    style={styles.chartScrollView}>
                    <LineChart
                        data={{
                            labels: chartData.labels,
                            datasets: [
                                {
                                    data: chartData.amounts,
                                    color: (opacity = 1) => `rgba(224, 108, 14, ${opacity})`,
                                    strokeWidth: 2,
                                },
                            ],
                        }}
                        width={chartWidth}
                        height={220}
                        chartConfig={{
                            backgroundColor: '#fff',
                            backgroundGradientFrom: '#fff',
                            backgroundGradientTo: '#fff',
                            decimalPlaces: 0,
                            color: (opacity = 1) => `rgba(224, 108, 14, ${opacity})`,
                            labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                            style: { borderRadius: 16 },
                            propsForDots: { r: '4', strokeWidth: '2', stroke: '#E06C0E' },
                        }}
                        bezier
                        style={styles.chart}
                        fromZero
                    />
                </ScrollView>

                <Text style={[styles.sectionTitle, { marginTop: 24 }]}>
                    Records Count
                </Text>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={true}
                    contentContainerStyle={styles.chartScrollContent}
                    style={styles.chartScrollView}>
                    <BarChart
                        data={{
                            labels: chartData.labels,
                            datasets: [{ data: chartData.counts }],
                        }}
                        width={chartWidth}
                        height={220}
                        chartConfig={{
                            backgroundColor: '#fff',
                            backgroundGradientFrom: '#fff',
                            backgroundGradientTo: '#fff',
                            decimalPlaces: 0,
                            color: (opacity = 1) => `rgba(224, 108, 14, ${opacity})`,
                            labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                            barPercentage: 0.7,
                        }}
                        style={styles.chart}
                        showValuesOnTopOfBars
                        fromZero
                    />
                </ScrollView>
            </View>

        </>
    );
};

const styles = StyleSheet.create({
    chartsContainer: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000',
        marginBottom: 12,
    },
    chart: { marginVertical: 8, borderRadius: 16 },
    chartScrollView: { marginVertical: 8 },
    chartScrollContent: { paddingRight: 16 },
});

export default ReportCharts;
