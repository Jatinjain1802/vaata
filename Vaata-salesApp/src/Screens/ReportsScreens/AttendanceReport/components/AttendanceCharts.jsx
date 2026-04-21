import React from 'react';
import { View, Text, StyleSheet, Dimensions, ScrollView } from 'react-native';
import { LineChart, PieChart } from 'react-native-chart-kit';
import Icon from 'react-native-vector-icons/Feather';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const AttendanceCharts = ({ chartData, chartWidth, categoryData }) => {
    // Only scroll if more than 5 items
    const minItemsForScroll = 5;

    // Chart Config
    const chartConfig = {
        backgroundColor: '#ffffff',
        backgroundGradientFrom: '#ffffff',
        backgroundGradientTo: '#ffffff',
        decimalPlaces: 1,
        color: (opacity = 1) => `rgba(224, 108, 14, ${opacity})`,
        labelColor: (opacity = 1) => `rgba(100, 116, 139, ${opacity})`,
        style: { borderRadius: 16 },
        propsForDots: {
            r: '6',
            strokeWidth: '2',
            stroke: '#E06C0E',
            fill: '#fff'
        },
        propsForBackgroundLines: {
            strokeDasharray: '', // solid lines
            strokeOpacity: 0.05,
        },
    };

    if (!chartData || chartData.labels.length === 0) {
        return (
            <View style={styles.chartCard} >
                <Text style={{ textAlign: 'center', color: '#666', padding: 20 }}>No chart data available</Text>
            </View>
        )
    }

    return (
        <View style={styles.container}>
            {/* Work Hours Trend */}
            <View style={styles.chartCard}>
                <View style={styles.headerRow}>
                    <View>
                        <Text style={styles.chartTitle}>Work Hours Trend</Text>
                        <Text style={styles.chartSubtitle}>Daily analysis of productive hours</Text>
                        {(chartData?.labels?.length || 0) > minItemsForScroll && (
                            <Text style={styles.swipeHint}>Swipe to see more →</Text>
                        )}
                    </View>
                    <View style={styles.iconContainer}>
                        <Icon name="activity" size={20} color="#E06C0E" />
                    </View>
                </View>

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 0 }}
                >
                    <LineChart
                        data={{
                            labels: chartData.labels,
                            datasets: [{ data: chartData.data }]
                        }}
                        width={chartWidth}
                        height={220}
                        yAxisSuffix="h"
                        chartConfig={chartConfig}
                        bezier
                        style={styles.chart}
                        fromZero
                        withInnerLines={true}
                        withOuterLines={false}
                        withVerticalLines={false}
                    />
                </ScrollView>
            </View>

            {/* Attendance Distribution */}
            <View style={styles.chartCard}>
                <View style={styles.headerRow}>
                    <View>
                        <Text style={styles.chartTitle}>Attendance Mix</Text>
                        <Text style={styles.chartSubtitle}>Distribution by record types</Text>
                    </View>
                    <View style={styles.iconContainer}>
                        <Icon name="pie-chart" size={20} color="#E06C0E" />
                    </View>
                </View>

                <PieChart
                    data={categoryData}
                    width={SCREEN_WIDTH - 64}
                    height={180}
                    chartConfig={chartConfig}
                    accessor={"population"}
                    backgroundColor={"transparent"}
                    paddingLeft={"15"}
                    center={[0, 0]}
                    absolute
                />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: 24,
    },
    chartCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 20,
        marginBottom: 16,
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
        gap: 8,
    },
    chartTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#0F172A',
    },
    chartSubtitle: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 2,
        fontWeight: '500',
    },
    swipeHint: {
        fontSize: 10,
        fontWeight: '600',
        color: '#E06C0E',
        marginTop: 4,
        fontStyle: 'italic',
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: '#FFF2E8',
        justifyContent: 'center',
        alignItems: 'center',
    },
    chart: {
        marginVertical: 8,
        borderRadius: 16,
    },
});

export default AttendanceCharts;

