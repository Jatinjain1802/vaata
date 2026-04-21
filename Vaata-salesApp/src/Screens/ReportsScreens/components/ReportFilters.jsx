import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
} from 'react-native';

const ReportFilters = ({
    filters,
    selectedFilter,
    onFilterChange,
    statusFilters,
    selectedStatus,
    onStatusChange,
    getStatusColor,
}) => {
    return (
        <View>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.filtersContainer}
                contentContainerStyle={styles.filtersContent}>
                {filters.map((filter) => (
                    <TouchableOpacity
                        key={filter}
                        style={[
                            styles.filterChip,
                            selectedFilter === filter && styles.filterChipActive,
                        ]}
                        onPress={() => onFilterChange(filter)}>
                        <Text
                            style={[
                                styles.filterChipText,
                                selectedFilter === filter && styles.filterChipTextActive,
                            ]}>
                            {filter}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            {statusFilters && statusFilters.length > 0 && (
                <View style={styles.statusFiltersContainer}>
                    {statusFilters.map((status) => (
                        <TouchableOpacity
                            key={status}
                            style={[
                                styles.statusFilterChip,
                                selectedStatus === status && [
                                    styles.statusFilterChipActive,
                                    { backgroundColor: getStatusColor(status.toLowerCase()) },
                                ],
                            ]}
                            onPress={() => onStatusChange(status)}>
                            <Text
                                style={[
                                    styles.statusFilterText,
                                    selectedStatus === status && styles.statusFilterTextActive,
                                ]}>
                                {status}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    filtersContainer: { marginBottom: 16 },
    filtersContent: { paddingRight: 16 },
    filterChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 2,
        borderColor: '#E06C0E',
        marginRight: 8,
        minWidth: 60,
        alignItems: 'center',
        justifyContent: 'center',
    },
    filterChipActive: { backgroundColor: '#E06C0E', borderColor: '#E06C0E' },
    filterChipText: {
        fontSize: 13,
        color: '#E06C0E',
        fontWeight: '500',
        textAlign: 'center',
    },
    filterChipTextActive: { color: '#fff' },
    statusFiltersContainer: {
        flexDirection: 'row',
        marginBottom: 16,
        gap: 8,
        flexWrap: 'wrap',
    },
    statusFilterChip: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#E0E0E0',
        minWidth: 70,
        alignItems: 'center',
        justifyContent: 'center',
    },
    statusFilterChipActive: { borderColor: 'transparent' },
    statusFilterText: {
        fontSize: 12,
        color: '#666',
        fontWeight: '500',
        textAlign: 'center',
    },
    statusFilterTextActive: { color: '#fff' },
});

export default ReportFilters;
