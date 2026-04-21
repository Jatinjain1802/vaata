import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Animated, Easing } from 'react-native';
import { LineChart, PieChart } from 'react-native-chart-kit';
import Icon from 'react-native-vector-icons/Feather';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const STATUS_COLORS = {
    IN: '#10B981',
    OUT: '#EF4444',
};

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
                    top: isTop ? data.y - 75 : data.y + 10,
                    left: Math.max(0, data.x - (data.xOffset || 50)),
                    opacity: fadeAnim,
                    transform: [{ scale: scaleAnim }]
                }
            ]}>
            {!isTop && <View style={[styles.tooltipArrow, styles.arrowUp]} />}
            <View style={styles.tooltipContent}>
                <Text style={styles.tooltipLabel}>{data.label}</Text>
                <View style={styles.tooltipDivider} />
                {Array.isArray(data.value) ? (
                    data.value.map((v, i) => (
                        <View key={i} style={styles.tooltipValueRow}>
                            <View style={[styles.statusIndicator, { backgroundColor: v.color }]} />
                            <Text style={styles.tooltipValueText}>{v.text}</Text>
                        </View>
                    ))
                ) : (
                    <Text style={styles.tooltipPrimaryValue}>{data.value}</Text>
                )}
            </View>
            {isTop && <View style={styles.tooltipArrow} />}
        </Animated.View >
    );
};

const StockCharts = ({
    chartData,
    chartWidth: initialChartWidth,
    categoryData,
}) => {
    // Only scroll if more than 5 items
    const minItemsForScroll = 5;
    const itemWidth = 60;

    // Calculate dynamic chart width
    const calculatedWidth = (chartData?.labels?.length || 0) > minItemsForScroll
        ? chartData.labels.length * itemWidth + 40 // Add padding
        : SCREEN_WIDTH - 64; // Default full width minus padding

    const finalChartWidth = Math.max(calculatedWidth, SCREEN_WIDTH - 64);

    const [lineTooltip, setLineTooltip] = useState(null);
    const [barTooltip, setBarTooltip] = useState(null);

    if (!chartData || chartData.labels.length === 0) return null;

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


            {/* Category Breakdown */}
            {categoryData && categoryData.length > 0 && (
                <View style={styles.chartCard}>
                    <Text style={styles.chartTitle}>Overall Distribution</Text>
                    <Text style={styles.chartSubtitle}>Total In vs Out</Text>
                    <PieChart
                        data={categoryData}
                        width={SCREEN_WIDTH - 64}
                        height={180}
                        chartConfig={commonChartConfig}
                        accessor="population"
                        backgroundColor="transparent"
                        paddingLeft="15"
                        absolute
                    />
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
        alignItems: 'center',
        marginBottom: 24,
    },
    chartTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
    chartSubtitle: { fontSize: 12, color: '#64748B', marginTop: 2, fontWeight: '500' },
    hintBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        gap: 4,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    hintText: { fontSize: 10, fontWeight: '700', color: '#64748B' },
    swipeHint: {
        fontSize: 10,
        fontWeight: '600',
        color: '#E06C0E',
        marginTop: 4,
        fontStyle: 'italic',
    },
    chartWrapper: { position: 'relative' },
    chart: { borderRadius: 16, marginTop: 10 },

    // Bar Chart
    barChartWrapper: { position: 'relative', height: 240, marginTop: 10 },
    gridLines: {
        position: 'absolute',
        top: 40,
        left: 0,
        right: 0,
        height: 150,
        justifyContent: 'space-between',
    },
    gridLine: { height: 1.5, backgroundColor: '#F8FAFC' },
    barsContainer: { flexDirection: 'row', alignItems: 'flex-end', height: 240, justifyContent: 'space-between' },
    barColumn: { width: 60, alignItems: 'center' },
    barTotalText: { fontSize: 11, fontWeight: '800', color: '#0F172A', marginBottom: 8 },
    barStack: { width: 22, backgroundColor: '#F1F5F9', borderRadius: 4, overflow: 'hidden', justifyContent: 'flex-end' },
    barSeg: { width: '100%' },
    barLabelText: { fontSize: 10, color: '#64748B', marginTop: 12, fontWeight: '700' },

    // Enhanced Tooltip - Compact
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

        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    tooltipLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 9, fontWeight: '700', textTransform: 'uppercase', textAlign: 'center' },
    tooltipDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: 4 },
    tooltipPrimaryValue: { color: '#fff', fontSize: 13, fontWeight: '800', textAlign: 'center' },
    tooltipValueRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 2, gap: 4 },
    statusIndicator: { width: 5, height: 5, borderRadius: 2.5 },
    tooltipValueText: { color: '#fff', fontSize: 10, fontWeight: '600' },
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
        borderBottomColor: '#1E293B',
    },

    // Legend
    premiumLegend: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 16,
        marginTop: 24,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    statusDot: { width: 8, height: 8, borderRadius: 4 },
    legendLabel: { fontSize: 11, fontWeight: '700', color: '#475569' },
});

export default StockCharts;
