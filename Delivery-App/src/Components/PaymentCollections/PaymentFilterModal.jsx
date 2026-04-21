import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    Modal,
    StyleSheet,
    ScrollView,
    Platform,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import DatePicker from 'react-native-date-picker';

const PaymentFilterModal = ({
    visible,
    onClose,
    initialDateFilter,
    initialFromDate,
    initialToDate,
    initialSortBy,
    initialSortOrder,
    onApply,
}) => {
    const { t } = useTranslation();

    const [dateFilter, setDateFilter] = useState('All');
    const [fromDate, setFromDate] = useState(null);
    const [toDate, setToDate] = useState(null);
    const [sortBy, setSortBy] = useState('created_at');
    const [sortOrder, setSortOrder] = useState('desc');

    // Date picker visibility states
    const [showFromPicker, setShowFromPicker] = useState(false);
    const [showToPicker, setShowToPicker] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (visible) {
            setDateFilter(initialDateFilter || 'All');
            setFromDate(initialFromDate);
            setToDate(initialToDate);
            setSortBy(initialSortBy || 'created_at');
            setSortOrder(initialSortOrder || 'desc');
        }
    }, [visible, initialDateFilter, initialFromDate, initialToDate, initialSortBy, initialSortOrder]);

    const handleApply = () => {
        if (dateFilter === 'CustomRange') {
            if (!fromDate || !toDate) {
                setError(t('filterModal.errorDates') || 'Please select both dates.');
                return;
            }
            if (fromDate > toDate) {
                setError(t('filterModal.errorDateRange') || 'Start date cannot be after end date.');
                return;
            }
        }

        setError('');
        onApply({
            dateFilter,
            fromDate: dateFilter === 'CustomRange' ? fromDate : null,
            toDate: dateFilter === 'CustomRange' ? toDate : null,
            sortBy,
            sortOrder,
        });
        onClose();
    };

    const handleReset = () => {
        setDateFilter('All');
        setFromDate(null);
        setToDate(null);
        setSortBy('created_at');
        setSortOrder('desc');
        setError('');
    };

    const dateOptions = [
        { label: t('orders.dateFilter.today') || 'Today', value: 'Today' },
        { label: t('orders.dateFilter.yesterday') || 'Yesterday', value: 'Yesterday' },
        { label: t('orders.dateFilter.thisMonth') || 'This Month', value: 'This Month' },
        { label: t('orders.dateFilter.all') || 'All', value: 'All' },
        { label: t('common.custom') || 'CustomRange', value: 'CustomRange' },
    ];

    const sortOptions = [
        { label: t('paymentCollections.sortOptions.date') || 'Date', value: 'date' },
        { label: t('paymentCollections.sortOptions.amount') || 'Amount', value: 'amount' },
        { label: t('paymentCollections.sortOptions.customer') || 'Customer', value: 'customer' },
        { label: t('paymentCollections.sortOptions.createdAt') || 'Created At', value: 'created_at' },
    ];

    const orderOptions = [
        { label: t('paymentCollections.sortOptions.desc') || 'Descending', value: 'desc' },
        { label: t('paymentCollections.sortOptions.asc') || 'Ascending', value: 'asc' },
    ];

    const renderSectionTitle = (title) => (
        <Text style={styles.sectionTitle}>{title}</Text>
    );

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}>
            <TouchableOpacity
                style={styles.modalOverlay}
                activeOpacity={1}
                onPressOut={onClose}>
                <TouchableOpacity activeOpacity={1} style={styles.modalContainer}>
                    <View style={styles.header}>
                        <Text style={styles.modalTitle}>{t('common.filterAndSort') || 'Filter & Sort'}</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color="#666" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.contentContainer} showsVerticalScrollIndicator={false}>
                        {/* Date Filter Section */}
                        {renderSectionTitle(t('expenseClaims.buttons.date') || 'Date Period')}
                        <View style={styles.chipsContainer}>
                            {dateOptions.map((option) => (
                                <TouchableOpacity
                                    key={option.value}
                                    style={[
                                        styles.chip,
                                        dateFilter === option.value && styles.activeChip,
                                    ]}
                                    onPress={() => {
                                        setDateFilter(option.value);
                                        if (option.value !== 'CustomRange') {
                                            setFromDate(null);
                                            setToDate(null);
                                        }
                                    }}>
                                    <Text
                                        style={[
                                            styles.chipText,
                                            dateFilter === option.value && styles.activeChipText,
                                        ]}>
                                        {option.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        {/* Custom Date Pickers */}
                        {dateFilter === 'CustomRange' && (
                            <View style={styles.datePickerContainer}>
                                <TouchableOpacity
                                    style={styles.dateInput}
                                    onPress={() => setShowFromPicker(true)}>
                                    <Text style={styles.dateLabel}>{t('filterModal.from') || 'From'}</Text>
                                    <Text style={styles.dateValue}>
                                        {fromDate ? fromDate.toLocaleDateString() : 'Select Date'}
                                    </Text>
                                    <Ionicons name="calendar-outline" size={20} color="#666" />
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.dateInput}
                                    onPress={() => setShowToPicker(true)}>
                                    <Text style={styles.dateLabel}>{t('filterModal.to') || 'To'}</Text>
                                    <Text style={styles.dateValue}>
                                        {toDate ? toDate.toLocaleDateString() : 'Select Date'}
                                    </Text>
                                    <Ionicons name="calendar-outline" size={20} color="#666" />
                                </TouchableOpacity>
                            </View>
                        )}

                        {/* Sort By Section */}
                        {renderSectionTitle(t('paymentCollections.sortBy') || 'Sort By')}
                        <View style={styles.chipsContainer}>
                            {sortOptions.map((option) => (
                                <TouchableOpacity
                                    key={option.value}
                                    style={[
                                        styles.chip,
                                        sortBy === option.value && styles.activeChip,
                                    ]}
                                    onPress={() => setSortBy(option.value)}>
                                    <Text
                                        style={[
                                            styles.chipText,
                                            sortBy === option.value && styles.activeChipText,
                                        ]}>
                                        {option.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        {/* Sort Order Section */}
                        {renderSectionTitle(t('paymentCollections.order') || 'Order')}
                        <View style={styles.chipsContainer}>
                            {orderOptions.map((option) => (
                                <TouchableOpacity
                                    key={option.value}
                                    style={[
                                        styles.chip,
                                        sortOrder === option.value && styles.activeChip,
                                    ]}
                                    onPress={() => setSortOrder(option.value)}>
                                    <Text
                                        style={[
                                            styles.chipText,
                                            sortOrder === option.value && styles.activeChipText,
                                        ]}>
                                        {option.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </ScrollView>

                    {/* Error Message */}
                    {error ? (
                        <View style={styles.errorContainer}>
                            <Ionicons name="alert-circle" size={18} color="red" />
                            <Text style={styles.errorText}>{error}</Text>
                        </View>
                    ) : null}

                    {/* Footer Actions */}
                    <View style={styles.footer}>
                        <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
                            <Text style={styles.resetButtonText}>{t('filterModal.resetFilter') || 'Reset'}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.applyButton} onPress={handleApply}>
                            <Text style={styles.applyButtonText}>{t('filterModal.applyFilter') || 'Apply'}</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Date Pickers */}
                    <DatePicker
                        modal
                        open={showFromPicker}
                        date={fromDate || new Date()}
                        mode="date"
                        onConfirm={(date) => {
                            setShowFromPicker(false);
                            setFromDate(date);
                        }}
                        onCancel={() => setShowFromPicker(false)}
                    />
                    <DatePicker
                        modal
                        open={showToPicker}
                        date={toDate || new Date()}
                        mode="date"
                        onConfirm={(date) => {
                            setShowToPicker(false);
                            setToDate(date);
                        }}
                        onCancel={() => setShowToPicker(false)}
                    />

                </TouchableOpacity>
            </TouchableOpacity>
        </Modal >
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 20,
        maxHeight: '80%',
        width: '100%',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
    },
    contentContainer: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 12,
        marginTop: 8,
    },
    chipsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginBottom: 16,
    },
    chip: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#eee',
        backgroundColor: '#f9f9f9',
    },
    activeChip: {
        backgroundColor: '#FFF2E8',
        borderColor: '#E06C0E',
    },
    chipText: {
        fontSize: 14,
        color: '#666',
    },
    activeChipText: {
        color: '#E06C0E',
        fontWeight: '600',
    },
    datePickerContainer: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 16,
    },
    dateInput: {
        flex: 1,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 12,
        padding: 12,
        backgroundColor: '#fafafa',
    },
    dateLabel: {
        fontSize: 12,
        color: '#999',
        marginBottom: 4,
    },
    dateValue: {
        fontSize: 14,
        color: '#333',
        fontWeight: '500',
        marginBottom: 4,
    },
    footer: {
        flexDirection: 'row',
        gap: 12,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#eee',
    },
    resetButton: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#ddd',
        alignItems: 'center',
    },
    resetButtonText: {
        fontSize: 16,
        color: '#666',
        fontWeight: '600',
    },
    applyButton: {
        flex: 2, // Bigger apply button
        backgroundColor: '#E06C0E',
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
    },
    applyButtonText: {
        fontSize: 16,
        color: '#fff',
        fontWeight: 'bold',
    },
    errorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 10,
        gap: 8,
        padding: 8,
        backgroundColor: '#FEE2E2',
        borderRadius: 8,
    },
    errorText: {
        color: 'red',
        fontSize: 14,
        fontWeight: '500',
    },
});

export default PaymentFilterModal;
