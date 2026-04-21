import React, { useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, Image, LayoutAnimation, Platform, UIManager } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { API, BASE_URL } from '../../../../Config/api';

if (Platform.OS === 'android') {
    if (UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
    }
}

const PaymentCard = React.memo(({ item, formatDate, formatCurrency, getStatusColor }) => {
    const { t } = useTranslation();
    const [expanded, setExpanded] = useState(false);
    const [viewingReceiptIndex, setViewingReceiptIndex] = useState(null);
    const [orderDetails, setOrderDetails] = useState(null);
    const [loadingOrder, setLoadingOrder] = useState(false);

    const toggleExpand = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        const willExpand = !expanded;
        setExpanded(willExpand);

        if (willExpand) {
            if (item.order_id && !orderDetails) {
                fetchOrderDetails(item.order_id);
            }
        }
    };

    const fetchOrderDetails = async (orderId) => {
        try {
            console.log(`[PaymentReport] Fetching Order Details for ID: ${orderId}`);
            setLoadingOrder(true);
            const response = await axios.get(API.ORDER_DETAILS(orderId));
            console.log('[PaymentReport] Order Details API Response:', JSON.stringify(response.data, null, 2));
            const data = response.data?.data || response.data;
            setOrderDetails(data);
        } catch (error) {
            console.error('[PaymentReport] Error fetching order details:', error);
        } finally {
            setLoadingOrder(false);
        }
    };

    // Parse receipt URLs (using Payment Proof Logic)
    let receiptUrls = [];
    // Check for various potential image fields
    const potentialImageFields = ['proof_image', 'payment_proof', 'receipt_image', 'imageUrl', 'image', 'img_url'];

    // Try primary known field or fallback
    if (item.proof_image) {
        if (Array.isArray(item.proof_image)) {
            receiptUrls = item.proof_image;
        } else if (typeof item.proof_image === 'string') {
            try {
                if (item.proof_image.trim().startsWith('[')) {
                    receiptUrls = JSON.parse(item.proof_image);
                } else {
                    receiptUrls = [item.proof_image];
                }
            } catch (e) {
                receiptUrls = [item.proof_image];
            }
        }
    } else {
        for (const field of potentialImageFields) {
            if (item[field]) {
                if (Array.isArray(item[field])) {
                    receiptUrls = item[field];
                } else {
                    receiptUrls.push(item[field]);
                }
                break;
            }
        }
    }

    const hasReceipt = receiptUrls.length > 0;
    const isApproved = item.status?.toLowerCase() === 'approved' || item.status?.toLowerCase() === 'collected';
    const isRejected = item.status?.toLowerCase() === 'rejected';
    const hasDescription = !!(item.notes || item.remarks || item.description);

    const canExpand = hasReceipt || isApproved || isRejected || hasDescription;

    // Determine Icon based on payment mode if available
    const getPaymentIcon = (mode) => {
        const m = mode?.toLowerCase();
        if (m?.includes('cash')) return 'cash';
        if (m?.includes('upi') || m?.includes('phonepe') || m?.includes('gpay')) return 'cellphone-nfc';
        if (m?.includes('cheque') || m?.includes('check')) return 'checkbook';
        if (m?.includes('card')) return 'credit-card';
        return 'cash-multiple';
    };
    // Normalize payment mode for display
    const getNormalizedMode = (mode) => {
        if (!mode) return 'Others';
        const lower = mode.toLowerCase();
        if (lower.includes('upi') || lower.includes('google') || lower.includes('phone') || lower.includes('gpay')) return 'UPI';
        if (lower.includes('cash')) return 'Cash';
        if (lower.includes('card')) return 'Card';
        if (lower.includes('cheque') || lower.includes('check')) return 'Cheque';
        if (lower.includes('bank') || lower.includes('neft') || lower.includes('imps') || lower.includes('transfer')) return 'Bank Transfer';
        return mode;
    };

    const paymentModeDisp = item.payment_mode || item.payment_method || item.mode || item.type || 'Others';
    const normalizedMode = getNormalizedMode(paymentModeDisp);

    return (
        <View style={styles.expenseProCard}>
            <TouchableOpacity
                activeOpacity={0.8}
                onPress={toggleExpand}
                // disabled={!canExpand} // Always allow expand to see details if any
                style={styles.cardTouchable}>

                <View style={styles.expenseProHeader}>
                    <View style={styles.categoryIconCircle}>
                        <MaterialCommunityIcons
                            name={getPaymentIcon(item.payment_mode || item.mode)}
                            size={24}
                            color="#E06C0E"
                        />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.expenseCode}>{item.customer_name || item.payer_name || 'Unknown Payer'}</Text>
                        <Text style={styles.expenseDateSub}>
                            {formatDate(item.payment_date || item.date || item.created_at)}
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
                            {item.status ? t(`orders.status.${item.status.toLowerCase()}`, { defaultValue: item.status.toUpperCase() }) : t('orders.status.completed')}
                        </Text>
                    </View>
                    <View style={{ marginLeft: 8 }}>
                        {expanded ? (
                            <Icon name="chevron-up" size={16} color="#999" />
                        ) : (
                            <Icon name="chevron-down" size={16} color="#999" />
                        )}
                    </View>
                </View>
                <View style={styles.expenseProDivider} />
                <View style={styles.expenseProFooter}>
                    <View>
                        <Text style={styles.categoryLabel}>
                            {normalizedMode}
                        </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.expenseProAmount}>
                            {formatCurrency(parseFloat(item.amount || 0))}
                        </Text>
                    </View>
                </View>
            </TouchableOpacity>

            {expanded && (
                <View style={styles.expandedContent}>
                    {/* Approval/Rejection Details */}
                    {isApproved && item.approved_by && (
                        <View style={styles.detailCard}>
                            <View style={styles.detailHeader}>
                                <View style={[styles.iconCircle, { backgroundColor: '#F0FDF4', borderColor: '#DCFCE7' }]}>
                                    <Icon name="check" size={16} color="#16A34A" />
                                </View>
                                <View style={{ flex: 1, marginLeft: 12 }}>
                                    <Text style={styles.detailTitle}>
                                        Approved by {item.approved_by_name || item.approved_by}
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

                    {isRejected && (
                        <View style={styles.detailCard}>
                            <View style={styles.detailHeader}>
                                <View style={[styles.iconCircle, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
                                    <Icon name="x" size={16} color="#DC2626" />
                                </View>
                                <View style={{ flex: 1, marginLeft: 12 }}>
                                    <Text style={styles.detailTitle}>
                                        Rejected by {item.rejected_by_name || item.rejected_by || 'Admin'}
                                    </Text>
                                    {item.updated_at && ( // Assuming updated_at for rejection time if approved_date not present
                                        <Text style={styles.detailSubDate}>
                                            {`${new Date(item.updated_at).getDate()} ${new Date(item.updated_at).toLocaleString('en-US', { month: 'short' })}, ${new Date(item.updated_at).getFullYear()}`}
                                        </Text>
                                    )}
                                </View>
                            </View>
                            {(item.rejection_reason || item.reason || item.note) && (
                                <>
                                    <View style={styles.detailDivider} />
                                    <Text style={styles.reasonLabel}>{t('common.rejectionReason')}</Text>
                                    <Text style={styles.reasonValue}>{item.rejection_reason || item.reason || item.note}</Text>
                                </>
                            )}
                        </View>
                    )}

                    {/* Payment Mode Detail */}
                    <View style={styles.detailCard}>
                        <Text style={styles.genericLabel}>{t('common.paymentMode')}</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 8 }}>
                            <MaterialCommunityIcons
                                name={getPaymentIcon(paymentModeDisp)}
                                size={20}
                                color="#E06C0E"
                            />
                            <Text style={styles.reasonValue}>
                                {normalizedMode}
                                {normalizedMode.toLowerCase() !== paymentModeDisp.toLowerCase() ? ` (${paymentModeDisp})` : ''}
                            </Text>
                        </View>
                    </View>

                    {/* Transaction / Reference ID */}
                    {(item.transaction_id || item.reference_id) && (
                        <View style={styles.detailCard}>
                            <Text style={styles.genericLabel}>{t('common.transactionId')}</Text>
                            <Text style={styles.reasonValue}>{item.transaction_id || item.reference_id}</Text>
                        </View>
                    )}

                    {/* Notes/Description */}
                    {(item.notes || item.remarks || item.description) && (
                        <View style={styles.detailCard}>
                            <Text style={styles.genericLabel}>{t('common.notes')}</Text>
                            <Text style={styles.reasonValue}>{item.notes || item.remarks || item.description}</Text>
                        </View>
                    )}

                    {/* Order Details Section */}
                    {item.order_id && (
                        <View style={styles.detailCard}>
                            <View style={styles.detailHeader}>
                                <View style={[styles.iconCircle, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}>
                                    <Icon name="shopping-bag" size={16} color="#2563EB" />
                                </View>
                                <View style={{ flex: 1, marginLeft: 12 }}>
                                    <Text style={styles.detailTitle}>{t('orders.details.title')}</Text>
                                    <Text style={styles.detailSubDate}>{t('common.orderId')}: {item.order_id}</Text>
                                </View>
                            </View>
                            <View style={styles.detailDivider} />

                            {loadingOrder ? (
                                <ActivityIndicator size="small" color="#E06C0E" />
                            ) : orderDetails ? (
                                <View>
                                    <View style={styles.kvRow}>
                                        <Text style={styles.kvLabel}>{t('common.orderNumber')}:</Text>
                                        <Text style={styles.kvValue}>{orderDetails.order_uid || orderDetails.invoice_number || '-'}</Text>
                                    </View>
                                    <View style={styles.kvRow}>
                                        <Text style={styles.kvLabel}>{t('common.date')}:</Text>
                                        <Text style={styles.kvValue}>{formatDate(orderDetails.created_at)}</Text>
                                    </View>
                                    <View style={styles.kvRow}>
                                        <Text style={styles.kvLabel}>{t('common.amount')}:</Text>
                                        <Text style={styles.kvValue}>{formatCurrency(parseFloat(orderDetails.total || 0))}</Text>
                                    </View>
                                    {(orderDetails.payment_method || orderDetails.payment_mode) && (
                                        <View style={styles.kvRow}>
                                            <Text style={styles.kvLabel}>{t('orders.details.paymentMethod')}:</Text>
                                            <Text style={styles.kvValue}>{getNormalizedMode(orderDetails.payment_method || orderDetails.payment_mode)}</Text>
                                        </View>
                                    )}
                                    <View style={styles.kvRow}>
                                        <Text style={styles.kvLabel}>{t('common.status')}:</Text>
                                        <Text style={[styles.kvValue, { color: getStatusColor(orderDetails.status), fontWeight: '700' }]}>
                                            {t(`orders.status.${orderDetails.status?.toLowerCase()}`, { defaultValue: orderDetails.status?.toUpperCase() || '-' })}
                                        </Text>
                                    </View>
                                </View>
                            ) : (
                                <Text style={styles.errorText}>{t('common.orderLoadError')}</Text>
                            )}
                        </View>
                    )}

                    {/* Receipt Section */}
                    {hasReceipt ? (
                        <View style={styles.receiptSection}>
                            <Text style={styles.sectionHeaderSmall}>Attachments ({receiptUrls.length})</Text>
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
                                            // Assume filename only, append to payment proof path
                                            // API.PAYMENT_PROOF_IMAGES
                                            const basePath = API.PAYMENT_PROOF_IMAGES.endsWith('/') ? API.PAYMENT_PROOF_IMAGES : `${API.PAYMENT_PROOF_IMAGES}/`;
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
                                                    <Text style={styles.receiptName}>Proof {index + 1}</Text>
                                                </View>
                                                <View style={[styles.smallViewBtn, isViewing && styles.smallViewBtnActive]}>
                                                    <Text style={[styles.smallViewBtnText, isViewing && styles.smallViewBtnTextActive]}>
                                                        {isViewing ? 'Hidden' : 'View'}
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
                            <Text style={styles.noReceiptText}>No Attachments</Text>
                        </View>
                    )}
                </View>
            )}
        </View>
    );
});

const styles = StyleSheet.create({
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
    expenseCode: { fontSize: 14, fontWeight: '700', color: '#1E293B', flex: 1, flexWrap: 'wrap' },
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
    kvRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    kvLabel: {
        fontSize: 12,
        color: '#64748B',
        fontWeight: '500',
    },
    kvValue: {
        fontSize: 12,
        color: '#1E293B',
        fontWeight: '600',
    },
    errorText: {
        fontSize: 12,
        color: '#EF4444',
        fontStyle: 'italic',
    },
});

export default PaymentCard;
