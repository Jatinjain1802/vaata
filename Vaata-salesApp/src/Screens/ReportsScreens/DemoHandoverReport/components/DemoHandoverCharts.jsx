import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Animated, Easing } from 'react-native';
import { LineChart, PieChart } from 'react-native-chart-kit';
import Icon from 'react-native-vector-icons/Feather';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const Tooltip = ({ data, visible }) => {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.95)).current;

    useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                    easing: Easing.out(Easing.back(1.5)),
                }),
                Animated.timing(scaleAnim, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                    easing: Easing.out(Easing.back(1.5)),
                }),
            ]).start();
        } else {
            Animated.parallel([
                Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
                Animated.timing(scaleAnim, { toValue: 0.95, duration: 150, useNativeDriver: true }),
            ]).start();
        }
    }, [visible]);

    if (!data) return null;
    const position = data.position || 'top';
    const isTop = position === 'top';

    return (
        <Animated.View
            pointerEvents="none"
            style={[
                styles.tooltip,
                {
                    top: isTop ? data.y - 60 : data.y + 10,
                    left: Math.max(0, data.x - (data.xOffset || 50)),
                    opacity: fadeAnim,
                    transform: [{ scale: scaleAnim }]
                }
            ]}>
            {!isTop && <View style={[styles.tooltipArrow, styles.arrowUp]} />}
            <View style={styles.tooltipContent}>
                <Text style={styles.tooltipLabel}>{data.label}</Text>
                <View style={styles.tooltipDivider} />
                <Text style={styles.tooltipPrimaryValue}>{data.value}</Text>
            </View>
            {isTop && <View style={styles.tooltipArrow} />}
        </Animated.View >
    );
};

const DemoHandoverCharts = ({ chartData, categoryData }) => {
    // Only scroll if more than 5 items
    const minItemsForScroll = 5;
    const itemWidth = 60;
    const calculatedWidth = (chartData?.labels?.length || 0) > minItemsForScroll
        ? chartData.labels.length * itemWidth + 40
        : SCREEN_WIDTH - 64;
    const finalChartWidth = Math.max(calculatedWidth, SCREEN_WIDTH - 64);
    const [lineTooltip, setLineTooltip] = useState(null);

    if (!chartData || !chartData.labels || chartData.labels.length === 0) return null;

    const commonChartConfig = {
        backgroundColor: '#ffffff',
        backgroundGradientFrom: '#ffffff',
        backgroundGradientTo: '#ffffff',
        decimalPlaces: 0,
        color: (opacity = 1) => `rgba(224, 108, 14, ${opacity})`,
        labelColor: (opacity = 1) => `rgba(113, 113, 122, ${opacity})`,
        style: { borderRadius: 16 },
        propsForDots: { r: '6', strokeWidth: '2', stroke: '#E06C0E' },
        propsForBackgroundLines: { strokeOpacity: 0.05, strokeDasharray: '' },
    };

    return (
        <View style={styles.container}>
            {/* Handovers Trend */}
            <View style={[styles.chartCard, lineTooltip && { zIndex: 999 }]}>
                <View style={styles.headerRow}>
                    <View>
                        <Text style={styles.chartTitle}>Handover Trend</Text>
                        <Text style={styles.chartSubtitle}>Daily Products Handed Over</Text>
                    </View>
                </View>

                <View style={{ flexDirection: 'row', height: 220, alignItems: 'center' }}>
                    <View style={styles.yAxisLabels}>
                        {(() => {
                            const maxVal = Math.max(...(chartData.amounts || [0]), 1);
                            return [4, 3, 2, 1, 0].map((i) => (
                                <Text key={i} style={{ fontSize: 10, color: '#9CA3AF', fontWeight: '500' }}>
                                    {Math.round(maxVal * (i / 4))}
                                </Text>
                            ));
                        })()}
                    </View>

                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        <View style={[styles.chartWrapper, { width: finalChartWidth }]}>
                            <LineChart
                                data={{
                                    labels: chartData.labels,
                                    datasets: [{
                                        data: chartData.amounts,
                                        color: (opacity = 1) => `rgba(224, 108, 14, ${opacity})`,
                                        strokeWidth: 3,
                                    }],
                                }}
                                width={finalChartWidth}
                                height={220}
                                chartConfig={{
                                    ...commonChartConfig,
                                    paddingRight: 30,
                                }}
                                bezier
                                style={[styles.chart, { marginLeft: -25 }]}
                                fromZero
                                withHorizontalLabels={false}
                                onDataPointClick={(data) => {
                                    const isTop = data.y > 80;
                                    setLineTooltip({
                                        x: data.x,
                                        y: data.y,
                                        value: `${data.value} Products`,
                                        label: chartData.labels[data.index],
                                        position: isTop ? 'top' : 'bottom',
                                        xOffset: 50
                                    });
                                    setTimeout(() => setLineTooltip(null), 3000);
                                }}
                            />
                            <Tooltip data={lineTooltip} visible={!!lineTooltip} />
                        </View>
                    </ScrollView>
                </View>
            </View>

            {/* Product Category Breakdown */}
            {categoryData && categoryData.length > 0 && (
                <View style={styles.chartCard}>
                    <Text style={styles.chartTitle}>Product Breakdown</Text>
                    <Text style={styles.chartSubtitle}>Distribution by Product Type</Text>
                    <View style={{ alignItems: 'center' }}>
                        <PieChart
                            data={categoryData}
                            width={SCREEN_WIDTH - 64}
                            height={220}
                            chartConfig={commonChartConfig}
                            accessor="population"
                            backgroundColor="transparent"
                            paddingLeft="15"
                            center={[(SCREEN_WIDTH - 64) / 4, 0]}
                            hasLegend={false}
                            absolute
                        />
                    </View>

                    <View style={styles.legendContainer}>
                        {categoryData.map((item, index) => (
                            <View key={index} style={styles.legendItem}>
                                <View style={[styles.legendIndicator, { backgroundColor: item.color }]} />
                                <View style={styles.legendTextContainer}>
                                    <Text style={styles.legendLabel}>
                                        {item.name}
                                    </Text>
                                    <Text style={styles.legendValue}>
                                        {item.population}
                                    </Text>
                                </View>
                            </View>
                        ))}
                    </View>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { marginBottom: 16 },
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
        marginBottom: 24,
    },
    chartTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#0F172A',
    },
    chartSubtitle: { fontSize: 12, color: '#64748B', marginTop: 2, fontWeight: '500' },
    yAxisLabels: {
        width: 30,
        height: 160,
        justifyContent: 'space-between',
        marginRight: 8,
        marginBottom: 16,
        alignItems: 'flex-end',
    },
    chartWrapper: { position: 'relative' },
    chart: { borderRadius: 16, marginTop: 10 },
    tooltip: {
        position: 'absolute',
        zIndex: 1000,
        alignItems: 'center',
        width: 100,
    },
    tooltipContent: {
        backgroundColor: '#1E293B',
        borderRadius: 8,
        paddingVertical: 6,
        paddingHorizontal: 8,
        width: '100%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    tooltipLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 9, fontWeight: '700', textTransform: 'uppercase', textAlign: 'center' },
    tooltipDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: 4 },
    tooltipPrimaryValue: { color: '#fff', fontSize: 13, fontWeight: '800', textAlign: 'center' },
    tooltipArrow: {
        width: 0,
        height: 0,
        borderLeftWidth: 6,
        borderRightWidth: 6,
        borderTopWidth: 6,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderTopColor: '#1E293B',
    },
    arrowUp: {
        borderTopWidth: 0,
        borderBottomWidth: 6,
        borderBottomColor: '#1E293B',
    },
    // Legend Styles
    legendContainer: {
        marginTop: 20,
        paddingHorizontal: 8,
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,

    },
    legendIndicator: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginRight: 10,
    },
    legendTextContainer: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    legendLabel: {
        fontSize: 14,
        color: '#334155',
        fontWeight: '500',
        flex: 1,
        marginRight: 10,
    },
    legendValue: {
        fontSize: 14,
        color: '#1E293B',
        fontWeight: '700',
    },
});

export default DemoHandoverCharts;
