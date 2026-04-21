import React, { useState, memo } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, LayoutAnimation, Platform, UIManager } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

if (Platform.OS === 'android') {
    if (UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
    }
}

const LeadCardBase = ({ item, formatDate, formatCurrency, getStatusColor }) => {
    const [expanded, setExpanded] = useState(false);

    const toggleExpand = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpanded(!expanded);
    };

    return (
        <View style={styles.leadProCard}>
            <TouchableOpacity
                activeOpacity={0.8}
                onPress={toggleExpand}
                style={styles.cardTouchable}>

                <View style={styles.leadProHeader}>
                    <View style={styles.categoryIconCircle}>
                        <MaterialCommunityIcons
                            name="account"
                            size={24}
                            color="#E06C0E"
                        />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.leadName}>{item.contact_person || item.shop_name || 'Unknown Contact'}</Text>
                        <Text style={styles.leadDateSub}>
                            {formatDate(item.created_at || item.createdAt || item.date)}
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
                </View>
                <View style={styles.leadProDivider} />
                <View style={styles.leadProFooter}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.sourceLabel}>
                            Source: {item.source ? item.source.toUpperCase() : 'UNKNOWN SOURCE'}
                        </Text>
                        <Text style={styles.leadCompany} numberOfLines={1}>
                            Co: {item.company_name || item.shop_name || 'No Company'}
                        </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', justifyContent: 'center' }}>
                        {expanded ? (
                            <Icon name="chevron-up" size={18} color="#94A3B8" />
                        ) : (
                            <Icon name="chevron-down" size={18} color="#94A3B8" />
                        )}
                    </View>
                </View>
            </TouchableOpacity>

            {expanded && (
                <View style={styles.expandedContent}>
                    {/* Contact Details */}
                    <View style={styles.detailRow}>
                        <Icon name="phone" size={14} color="#64748B" />
                        <Text style={styles.detailText}>{item.phone || item.mobile || 'N/A'}</Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Icon name="mail" size={14} color="#64748B" />
                        <Text style={styles.detailText}>{item.email || 'N/A'}</Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Icon name="map-pin" size={14} color="#64748B" />
                        <Text style={styles.detailText}>{item.address || 'N/A'},{item.city || 'N/A'},{item.state || 'N/A'},{item.postal_code || 'N/A'}</Text>
                    </View>

                    {/* Notes/Description */}
                    {item.notes && (
                        <View style={styles.notesBox}>
                            <Text style={styles.notesLabel}>Notes:</Text>
                            <Text style={styles.notesText}>{item.notes}</Text>
                        </View>
                    )}

                    {/* Additional Details */}
                    <View style={styles.notesBox}>
                        <Text style={styles.notesLabel}>Other Information:</Text>
                        <Text style={styles.detailTextSmall}>Industry: {item.industry_type || 'N/A'}</Text>
                        <Text style={styles.detailTextSmall}>Person: {item.person_name || 'N/A'}</Text>
                    </View>
                </View>
            )}
        </View>
    );
};

export const LeadCard = memo(LeadCardBase);

const LeadsList = ({
    loading,
    filteredReports,
    selectedFilter,
    formatDate,
    formatCurrency,
    getStatusColor,
}) => {
    return (
        <View style={styles.reportsSection}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{selectedFilter} Leads</Text>
                <Text style={styles.sectionSubtitle}>
                    {filteredReports.reduce((acc, curr) => acc + (curr.items?.length || 0), 0)} records
                </Text>
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#E06C0E" />
                </View>
            ) : filteredReports.length === 0 ? (
                <View style={styles.emptyState}>
                    <Icon name="user-x" size={48} color="#ccc" />
                    <Text style={styles.emptyStateText}>No leads found</Text>
                    <Text style={styles.emptyStateSubtext}>
                        Try selecting a different date or filter
                    </Text>
                </View>
            ) : (
                filteredReports.map((group, groupIdx) =>
                    group.items?.map((item, itemIdx) => (
                        <LeadCard
                            key={`${item.id || groupIdx}-${itemIdx}`}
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
    sectionTitle: { fontSize: 16, fontWeight: '600', color: '#000', marginBottom: 12 },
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
    leadProCard: {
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
    leadProHeader: {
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
    leadName: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
    leadDateSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
    statusBadgePro: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    statusTextPro: { fontSize: 10, fontWeight: '800' },
    leadProDivider: {
        height: 1,
        backgroundColor: '#F1F5F9',
        marginBottom: 12,
    },
    leadProFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    sourceLabel: {
        fontSize: 10,
        fontWeight: '800',
        color: '#E06C0E',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    leadCompany: { fontSize: 13, color: '#475569', marginTop: 2, maxWidth: 220, fontWeight: '500' },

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
        gap: 8,
    },
    detailText: { fontSize: 13, color: '#475569', fontWeight: '500' },
    notesBox: {
        backgroundColor: '#F1F5F9',
        padding: 10,
        borderRadius: 8,
        marginTop: 8,
    },
    notesLabel: { fontSize: 11, fontWeight: '700', color: '#64748B', marginBottom: 4 },
    notesText: { fontSize: 12, color: '#334155', lineHeight: 18 },
    valueRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 12,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
    },
    valueLabel: { fontSize: 12, fontWeight: '600', color: '#64748B' },
    valueText: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
    leadValueText: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
    detailTextSmall: { fontSize: 12, color: '#475569', marginBottom: 2 },
});

export default memo(LeadsList);
