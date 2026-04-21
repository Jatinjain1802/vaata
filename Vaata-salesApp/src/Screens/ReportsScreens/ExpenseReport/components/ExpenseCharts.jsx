import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Animated, Easing } from 'react-native';
import { LineChart, PieChart } from 'react-native-chart-kit';
import Icon from 'react-native-vector-icons/Feather';
import { useTranslation } from 'react-i18next';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const STATUS_COLORS = {
    APPROVED: '#10B981',
    PENDING: '#F59E0B',
    REJECTED: '#EF4444',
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

const ExpenseCharts = ({
    chartData,
    chartWidth: initialChartWidth, // Rename prop to avoid conflict/confusion if we recalculate
    categoryData,
}) => {
    const { t } = useTranslation();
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
            {/* Amount Trend */}
            <View style={[styles.chartCard, lineTooltip && { zIndex: 999 }]}>
                <View style={styles.headerRow}>
                    <View>
                        <Text style={styles.chartTitle}>{t('expenseReportScreen.charts.amountTrend')}</Text>
                        <Text style={styles.chartSubtitle}>{t('expenseReportScreen.charts.dailyExpense')}</Text>
                        {(chartData?.labels?.length || 0) > 5 && (
                            <Text style={styles.swipeHint}>{t('expenseReportScreen.charts.swipeMore')}</Text>
                        )}
                    </View>
                    <View style={styles.hintBadge}>
                        <Icon name="info" size={12} color="#E06C0E" />
                        <Text style={styles.hintText}>{t('expenseReportScreen.charts.tapDots')}</Text>
                    </View>
                </View>

                <View style={{ flexDirection: 'row', height: 220, alignItems: 'center' }}>
                    {/* Fixed Y-Axis */}
                    <View style={{
                        width: 40,
                        height: 160,
                        justifyContent: 'space-between',
                        marginRight: 8,
                        marginBottom: 16, // Align with chart area excluding x-labels
                        alignItems: 'flex-end',
                    }}>
                        {(() => {
                            const maxVal = Math.max(...(chartData.amounts || [0]), 1);
                            // Generate 4 segments (5 labels)
                            return [4, 3, 2, 1, 0].map((i) => (
                                <Text key={i} style={{ fontSize: 10, color: '#9CA3AF', fontWeight: '500' }}>
                                    {Math.round(maxVal * (i / 4)).toLocaleString()}
                                </Text>
                            ));
                        })()}
                    </View>

                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{ paddingRight: 40 }}>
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
                                    strokeWidth: 2,
                                    decimalPlaces: 0,
                                    propsForDots: { r: '4', strokeWidth: '2', stroke: '#E06C0E' },
                                    color: (opacity = 1) => `rgba(224, 108, 14, ${opacity})`,
                                    labelColor: (opacity = 1) => `rgba(100, 116, 139, ${opacity})`,
                                    paddingRight: 30, // Internal chart padding
                                }}
                                bezier
                                style={[styles.chart, { marginLeft: -25 }]} // Pull chart left to start from beginning
                                fromZero
                                withHorizontalLabels={false} // Hide Y-axis on scrolling chart
                                onDataPointClick={(data) => {
                                    // Determine if tooltip should be above or below based on Y position
                                    const isTop = data.y > 80; // If point is lower down (high Y), show tooltip on top. If high up (low Y), show bottom.
                                    setLineTooltip({
                                        x: data.x,
                                        y: data.y,
                                        value: `₹${data.value.toLocaleString()}`,
                                        label: chartData.labels[data.index],
                                        position: isTop ? 'top' : 'bottom',
                                        xOffset: 75
                                    });
                                    setTimeout(() => setLineTooltip(null), 3000);
                                }}
                            />
                            <Tooltip data={lineTooltip} visible={!!lineTooltip} />
                        </View>
                    </ScrollView>
                </View>
            </View>

            {/* Status Distribution */}
            {chartData.statusTrend && chartData.statusTrend.length > 0 && (
                <View style={[styles.chartCard, barTooltip && { zIndex: 999 }]} onStartShouldSetResponder={() => { setBarTooltip(null); return false; }}>
                    <View style={styles.headerRow}>
                        <View>
                            <Text style={styles.chartTitle}>{t('expenseReportScreen.charts.statusDistribution')}</Text>
                            <Text style={styles.chartSubtitle}>{t('expenseReportScreen.charts.dailyCount')}</Text>
                            {(chartData?.labels?.length || 0) > 5 && (
                                <Text style={styles.swipeHint}>{t('expenseReportScreen.charts.swipeMore')}</Text>
                            )}
                        </View>
                        <View style={styles.hintBadge}>
                            <Icon name="info" size={12} color="#E06C0E" />
                            <Text style={styles.hintText}>{t('expenseReportScreen.charts.tapBars')}</Text>
                        </View>
                    </View>

                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{ paddingRight: 20 }}>
                        <View style={[styles.barChartWrapper, { width: finalChartWidth }]}>
                            <View style={styles.gridLines}>
                                {[0, 1, 2, 3].map((i) => <View key={i} style={styles.gridLine} />)}
                            </View>

                            <View style={styles.barsContainer}>
                                {chartData.labels.map((label, index) => {
                                    const counts = chartData.statusTrend[index];
                                    const total = counts.reduce((a, b) => a + b, 0);
                                    const maxVal = Math.max(...chartData.statusTrend.map(d => d.reduce((a, b) => a + b, 0)), 1);
                                    const baseHeight = 150;

                                    // Calculate precise X position for space-between layout
                                    const totalWidth = finalChartWidth;
                                    const barWidth = 60;
                                    const numItems = chartData.labels.length;
                                    const freeSpace = Math.max(0, totalWidth - (numItems * barWidth));
                                    const gap = numItems > 1 ? freeSpace / (numItems - 1) : 0;
                                    const xPos = (index * (barWidth + gap)) + (barWidth / 2);

                                    return (
                                        <TouchableOpacity
                                            key={index}
                                            style={styles.barColumn}
                                            activeOpacity={0.8}
                                            onPress={() => {
                                                const yPos = baseHeight - (total / maxVal * baseHeight) + 40;
                                                const isTop = yPos > 80;
                                                setBarTooltip({
                                                    x: xPos,
                                                    y: yPos,
                                                    label: `${t('expenseReportScreen.charts.breakdown')}: ${label}`,
                                                    position: isTop ? 'top' : 'bottom',
                                                    xOffset: 50,
                                                    value: [
                                                        { text: `${t('expenseReportScreen.summary.approved')}: ${counts[0]}`, color: STATUS_COLORS.APPROVED },
                                                        { text: `${t('expenseReportScreen.summary.pending')}: ${counts[1]}`, color: STATUS_COLORS.PENDING },
                                                        { text: `${t('expenseReportScreen.summary.rejected')}: ${counts[2]}`, color: STATUS_COLORS.REJECTED },
                                                    ]
                                                });
                                                setTimeout(() => setBarTooltip(null), 4000);
                                            }}>
                                            <Text style={styles.barTotalText}>{total}</Text>
                                            <View style={[styles.barStack, { height: baseHeight }]}>
                                                <View style={[styles.barSeg, { height: (counts[2] / maxVal) * baseHeight, backgroundColor: STATUS_COLORS.REJECTED }]} />
                                                <View style={[styles.barSeg, { height: (counts[1] / maxVal) * baseHeight, backgroundColor: STATUS_COLORS.PENDING }]} />
                                                <View style={[styles.barSeg, { height: (counts[0] / maxVal) * baseHeight, backgroundColor: STATUS_COLORS.APPROVED, borderTopLeftRadius: 4, borderTopRightRadius: 4 }]} />
                                            </View>
                                            <Text style={styles.barLabelText}>{label}</Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                            <Tooltip data={barTooltip} visible={!!barTooltip} />
                        </View>
                    </ScrollView>

                    <View style={styles.premiumLegend}>
                        <View style={styles.legendItem}>
                            <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS.APPROVED }]} />
                            <Text style={styles.legendLabel}>{t('expenseReportScreen.summary.approved')}</Text>
                        </View>
                        <View style={styles.legendItem}>
                            <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS.PENDING }]} />
                            <Text style={styles.legendLabel}>{t('expenseReportScreen.summary.pending')}</Text>
                        </View>
                        <View style={styles.legendItem}>
                            <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS.REJECTED }]} />
                            <Text style={styles.legendLabel}>{t('expenseReportScreen.summary.rejected')}</Text>
                        </View>
                    </View>
                </View>
            )}

            {/* Category Breakdown */}
            {categoryData && categoryData.length > 0 && (
                <View style={styles.chartCard}>
                    <Text style={styles.chartTitle}>{t('expenseReportScreen.charts.categoryBreakdown')}</Text>
                    <Text style={styles.chartSubtitle}>{t('expenseReportScreen.charts.spendingByType')}</Text>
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
        // overflow: 'hidden', // REMOVED to allow tooltip to extend beyond bounds
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 24,
        gap: 8,
    },
    chartTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#0F172A',
        flex: 1,
        flexShrink: 1,
    },
    chartSubtitle: { fontSize: 12, color: '#64748B', marginTop: 2, fontWeight: '500' },
    hintBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        gap: 3,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        flexShrink: 1,
        maxWidth: 120,
    },
    hintText: {
        fontSize: 9,
        fontWeight: '700',
        color: '#64748B',
        flexShrink: 1,
    },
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
    },

    // Legend
    premiumLegend: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 12,
        marginTop: 24,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
        flexWrap: 'wrap',
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 4,
        paddingVertical: 2,
    },
    statusDot: { width: 8, height: 8, borderRadius: 4 },
    legendLabel: {
        fontSize: 10,
        fontWeight: '700',
        color: '#475569',
        flexShrink: 1,
    },
});

export default ExpenseCharts;
