import React, { useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, Image, LayoutAnimation, Platform, UIManager } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

import { API, BASE_URL } from '../../../../Config/api';

if (Platform.OS === 'android') {
    if (UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
    }
}

const ExpenseCard = React.memo(({ item, formatDate, formatCurrency, getStatusColor }) => {
    const { t } = useTranslation();
    const [expanded, setExpanded] = useState(false);
    const [viewingReceiptIndex, setViewingReceiptIndex] = useState(null);

    // Debugging: Check the structure of 'item' to fetch receipt image key
    // console.log('EXPENSE_ITEM_DEBUG:', JSON.stringify(item, null, 2));

    const toggleExpand = () => {
        console.log('Expanding Item:', item); // Specific log on interaction
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpanded(!expanded);
    };

    // Parse receipt URLs
    let receiptUrls = [];
    if (item.receipt_image_urls) {
        if (Array.isArray(item.receipt_image_urls)) {
            receiptUrls = item.receipt_image_urls;
        } else if (typeof item.receipt_image_urls === 'string') {
            try {
                // Check if it's a JSON stringified array or just a URL string
                if (item.receipt_image_urls.trim().startsWith('[')) {
                    receiptUrls = JSON.parse(item.receipt_image_urls);
                } else {
                    receiptUrls = [item.receipt_image_urls];
                }
            } catch (e) {
                receiptUrls = [item.receipt_image_urls];
            }
        }
    }

    // Fallback to legacy fields if main array is empty
    if (receiptUrls.length === 0) {
        const legacyParams = ['receipt_img', 'invoice_img', 'image', 'img_url'];
        for (const field of legacyParams) {
            if (item[field]) {
                receiptUrls.push(item[field]);
                break; // Take the first valid one found
            }
        }
    }

    const hasReceipt = receiptUrls.length > 0;
    const isApproved = item.status?.toLowerCase() === 'approved';
    const isRejected = item.status?.toLowerCase() === 'rejected';
    const hasDescription = !!item.description;

    const canExpand = hasReceipt || isApproved || isRejected || hasDescription;

    return (
        <View style={styles.expenseProCard}>
            <TouchableOpacity
                activeOpacity={0.8}
                onPress={toggleExpand}
                disabled={!canExpand}
                style={styles.cardTouchable}>

                <View style={styles.expenseProHeader}>
                    <View style={styles.categoryIconCircle}>
                        <MaterialCommunityIcons
                            name={
                                item.category === 'fuel'
                                    ? 'gas-station'
                                    : item.category === 'food'
                                        ? 'food'
                                        : item.category === 'travel'
                                            ? 'car'
                                            : 'dots-horizontal'
                            }
                            size={24}
                            color="#E06C0E"
                        />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.expenseCode}>{item.expense_code}</Text>
                        <Text style={styles.expenseDateSub}>
                            {formatDate(item.expense_date || item.date)}
                        </Text>
                    </View>
                    <View
                        style={[
                            styles.statusBadgePro,
                            { backgroundColor: getStatusColor(item.status) + '15' },
                        ]}>
                        <Text
                            style={[
                                styles.statusTextPro,
                                { color: getStatusColor(item.status) },
                            ]}>
                            {item.status?.toUpperCase()}
                        </Text>
                    </View>
                    {canExpand && (
                        <View style={{ marginLeft: 8 }}>
                            {expanded ? (
                                <Icon name="chevron-up" size={16} color="#999" />
                            ) : (
                                <Icon name="chevron-down" size={16} color="#999" />
                            )}
                        </View>
                    )}
                </View>
                <View style={styles.expenseProDivider} />
                <View style={styles.expenseProFooter}>
                    <View>
                        <Text style={styles.categoryLabel}>
                            {item.category?.toUpperCase()}
                        </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.expenseProAmount}>
                            {formatCurrency(parseFloat(item.amount))}
                        </Text>
                    </View>
                </View>
            </TouchableOpacity>

            {expanded && (
                <View style={styles.expandedContent}>
                    {/* Approval/Rejection Details */}
                    {item.status?.toLowerCase() === 'approved' && item.approved_by && (
                        <View style={styles.detailCard}>
                            <View style={styles.detailHeader}>
                                <View style={[styles.iconCircle, { backgroundColor: '#F0FDF4', borderColor: '#DCFCE7' }]}>
                                    <Icon name="check" size={16} color="#16A34A" />
                                </View>
                                <View style={{ flex: 1, marginLeft: 12 }}>
                                    <Text style={styles.detailTitle}>
                                        {t('expenseReportScreen.list.approvedBy')} {item.approved_by_name || item.approved_by}
                                    </Text>
                                    {item.approved_date && (
                                        <Text style={styles.detailSubDate}>
                                            {`${new Date(item.approved_date).getDate()} ${new Date(item.approved_date).toLocaleString('en-US', { month: 'short' })}, ${new Date(item.approved_date).getFullYear()} ${new Date(item.approved_date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`}
                                        </Text>
                                    )}
                                </View>
                            </View>
                        </View>
                    )}

                    {item.status?.toLowerCase() === 'rejected' && (
                        <View style={styles.detailCard}>
                            <View style={styles.detailHeader}>
                                <View style={[styles.iconCircle, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
                                    <Icon name="x" size={16} color="#DC2626" />
                                </View>
                                <View style={{ flex: 1, marginLeft: 12 }}>
                                    <Text style={styles.detailTitle}>
                                        {t('expenseReportScreen.list.rejectedBy')} {item.rejected_by_name || item.rejected_by || 'Admin'}
                                    </Text>
                                    {item.approved_date && (
                                        <Text style={styles.detailSubDate}>
                                            {`${new Date(item.approved_date).getDate()} ${new Date(item.approved_date).toLocaleString('en-US', { month: 'short' })}, ${new Date(item.approved_date).getFullYear()} ${new Date(item.approved_date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`}
                                        </Text>
                                    )}
                                </View>
                            </View>
                            {(item.rejection_reason || item.reason || item.note) && (
                                <>
                                    <View style={styles.detailDivider} />
                                    <Text style={styles.reasonLabel}>{t('expenseReportScreen.list.rejectionReason')}</Text>
                                    <Text style={styles.reasonValue}>{item.rejection_reason || item.reason || item.note}</Text>
                                </>
                            )}
                        </View>
                    )}

                    {/* Full Description */}
                    {item.description && (
                        <View style={styles.detailCard}>
                            <Text style={styles.genericLabel}>{t('expenseReportScreen.list.description')}</Text>
                            <Text style={styles.reasonValue}>{item.description}</Text>
                        </View>
                    )}

                    {/* Receipt Section */}
                    {hasReceipt ? (
                        <View style={styles.receiptSection}>
                            <Text style={styles.sectionHeaderSmall}>{t('expenseReportScreen.list.attachments')} ({receiptUrls.length})</Text>
                            <View style={styles.receiptListContainer}>
                                {receiptUrls.map((url, index) => {
                                    // Construct full URL
                                    let fullUrl = url;
                                    if (url && typeof url === 'string') {
                                        if (url.startsWith('http')) {
                                            fullUrl = url;
                                        } else if (url.startsWith('/')) {
                                            fullUrl = `${BASE_URL}${url}`;
                                        } else if (url.startsWith('uploads/')) {
                                            fullUrl = `${BASE_URL}/${url}`;
                                        } else {
                                            // Assume filename only, append to expense receipts path
                                            // Check API.EXPENSE_RECEIPTS trailing slash
                                            const basePath = API.EXPENSE_RECEIPTS.endsWith('/') ? API.EXPENSE_RECEIPTS : `${API.EXPENSE_RECEIPTS}/`;
                                            fullUrl = `${basePath}${url}`;
                                        }
                                    }

                                    const isViewing = viewingReceiptIndex === index;
                                    return (
                                        <View key={index} style={styles.receiptListItem}>
                                            <TouchableOpacity
                                                style={styles.receiptListHeader}
                                                onPress={() => setViewingReceiptIndex(isViewing ? null : index)}
                                                activeOpacity={0.7}>
                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                                    <Icon name="image" size={16} color="#64748B" />
                                                    <Text style={styles.receiptName}>{t('expenseReportScreen.list.receipt')} {index + 1}</Text>
                                                </View>
                                                <View style={[styles.smallViewBtn, isViewing && styles.smallViewBtnActive]}>
                                                    <Text style={[styles.smallViewBtnText, isViewing && styles.smallViewBtnTextActive]}>
                                                        {isViewing ? t('expenseReportScreen.list.hidden') : t('expenseReportScreen.list.view')}
                                                    </Text>
                                                </View>
                                            </TouchableOpacity>

                                            {isViewing && (
                                                <View style={styles.receiptPreview}>
                                                    <Image
                                                        source={{ uri: fullUrl }}
                                                        style={styles.receiptImage}
                                                        resizeMode="contain"
                                                    />
                                                </View>
                                            )}
                                        </View>
                                    );
                                })}
                            </View>
                        </View>
                    ) : (
                        <View style={styles.noReceiptBox}>
                            <Text style={styles.noReceiptText}>{t('expenseReportScreen.list.noReceipt')}</Text>
                        </View>
                    )}
                </View>
            )}
        </View>
    );
});

const ExpenseList = ({
    loading,
    filteredReports,
    selectedFilter,
    formatDate,
    formatCurrency,
    getStatusColor,
}) => {
    const { t } = useTranslation();
    return (
        <View style={styles.reportsSection}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{selectedFilter} {t('expenseReportScreen.list.reports')}</Text>
                <Text style={styles.sectionSubtitle}>
                    {filteredReports.reduce((acc, curr) => acc + (curr.items?.length || 0), 0)} {t('expenseReportScreen.list.records')}
                </Text>
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#E06C0E" />
                </View>
            ) : filteredReports.length === 0 ? (
                <View style={styles.emptyState}>
                    <Icon name="file" size={48} color="#ccc" />
                    <Text style={styles.emptyStateText}>{t('expenseReportScreen.list.noReports')}</Text>
                    <Text style={styles.emptyStateSubtext}>
                        {t('expenseReportScreen.list.tryDifferent')}
                    </Text>
                </View>
            ) : (
                filteredReports.map((group) =>
                    group.items?.map((item, itemIdx) => (
                        <ExpenseCard
                            key={`${item.id}-${itemIdx}`}
                            item={item}
                            formatDate={formatDate}
                            formatCurrency={formatCurrency}
                            getStatusColor={getStatusColor}
                        />
                    ))
                )
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    reportsSection: { marginTop: 8 },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000',
        marginBottom: 12,
        flex: 1,
        flexShrink: 1,
    },
    sectionSubtitle: { fontSize: 13, color: '#666' },
    loadingContainer: { paddingVertical: 40, alignItems: 'center' },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    emptyStateText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#666',
        marginTop: 16,
    },
    emptyStateSubtext: { fontSize: 13, color: '#999', marginTop: 4 },
    expenseProCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        marginBottom: 12,
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        overflow: 'hidden', // Contain expanded content
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    cardTouchable: {
        padding: 16,
    },
    expenseProHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    categoryIconCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#FFF7ED',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#FFEDD5',
    },
    expenseCode: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
    expenseDateSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
    statusBadgePro: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    statusTextPro: { fontSize: 10, fontWeight: '800' },
    expenseProDivider: {
        height: 1,
        backgroundColor: '#F1F5F9',
        marginBottom: 12,
    },
    expenseProFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    categoryLabel: {
        fontSize: 10,
        fontWeight: '800',
        color: '#E06C0E',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    expenseDesc: { fontSize: 13, color: '#475569', marginTop: 2, maxWidth: 200, fontWeight: '500' },
    expenseProAmount: { fontSize: 16, fontWeight: '800', color: '#0F172A' },

    // Expanded State Styles
    expandedContent: {
        paddingHorizontal: 16,
        paddingBottom: 16,
        backgroundColor: '#f8fafc',
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
        paddingTop: 12,
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
        gap: 6,
    },
    detailCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginBottom: 12,
    },
    detailHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
    },
    detailTitle: { fontSize: 13, fontWeight: '700', color: '#1E293B' },
    detailSubDate: { fontSize: 11, color: '#64748B', marginTop: 2, fontWeight: '500' },
    detailDivider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 10 },
    reasonLabel: { fontSize: 10, fontWeight: '700', color: '#EF4444', textTransform: 'uppercase', marginBottom: 4 },
    genericLabel: { fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase', marginBottom: 4 },
    reasonValue: { fontSize: 13, color: '#334155', lineHeight: 20 },
    detailText: { fontSize: 12, color: '#475569', fontWeight: '600' },
    receiptSection: { marginTop: 0 },
    viewReceiptBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFF7ED',
        padding: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#FED7AA',
        gap: 8,
    },
    viewReceiptText: { fontSize: 12, fontWeight: '700', color: '#E06C0E' },
    receiptPreview: {
        marginTop: 12,
        height: 300,
        backgroundColor: '#F1F5F9',
        borderRadius: 8,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    receiptImage: { width: '100%', height: '100%' },
    sectionHeaderSmall: {
        fontSize: 12,
        fontWeight: '700',
        color: '#94A3B8',
        marginBottom: 8,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    receiptListContainer: { gap: 8 },
    receiptListItem: {
        backgroundColor: '#fff',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        overflow: 'hidden',
        padding: 8,
    },
    receiptListHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    receiptName: { fontSize: 13, fontWeight: '600', color: '#475569' },
    smallViewBtn: {
        paddingVertical: 4,
        paddingHorizontal: 10,
        borderRadius: 6,
        backgroundColor: '#F1F5F9',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    smallViewBtnActive: {
        backgroundColor: '#FFF7ED',
        borderColor: '#FED7AA',
    },
    smallViewBtnText: { fontSize: 11, fontWeight: '700', color: '#64748B' },
    smallViewBtnTextActive: { color: '#E06C0E' },
    noReceiptBox: {
        padding: 12,
        alignItems: 'center',
        backgroundColor: '#F1F5F9',
        borderRadius: 8,
        marginTop: 8,
    },
    noReceiptText: { fontSize: 12, color: '#94A3B8', fontStyle: 'italic' },
});

export { ExpenseCard };
export default React.memo(ExpenseList);
