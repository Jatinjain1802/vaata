import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Calendar } from 'react-native-calendars';

const ReportCalendar = ({
    selectedDate,
    onDateSelect,
    markedDates,
    hideArrows,
    disableMonthChange,
    hideExtraDays
}) => {
    return (
        <View style={styles.calendarContainer}>
            <Text style={styles.sectionTitle}>Select Date</Text>
            <Calendar
                key={selectedDate}
                current={selectedDate}
                onDayPress={onDateSelect}
                markedDates={markedDates}
                markingType="multi-dot"
                hideArrows={hideArrows}
                disableMonthChange={disableMonthChange}
                hideExtraDays={hideExtraDays}
                enableSwipeMonths={!disableMonthChange}
                theme={{
                    backgroundColor: '#fff',
                    calendarBackground: '#fff',
                    textSectionTitleColor: '#666',
                    selectedDayBackgroundColor: '#E06C0E',
                    selectedDayTextColor: '#fff',
                    todayTextColor: '#E06C0E',
                    dayTextColor: '#000',
                    textDisabledColor: '#d9e1e8',
                    dotColor: '#E06C0E',
                    selectedDotColor: '#fff',
                    arrowColor: '#E06C0E',
                    monthTextColor: '#000',
                    indicatorColor: '#E06C0E',
                    textDayFontWeight: '500',
                    textMonthFontWeight: 'bold',
                    textDayHeaderFontWeight: '600',
                    textDayFontSize: 14,
                    textMonthFontSize: 16,
                    textDayHeaderFontSize: 12,
                }}
                style={styles.calendar}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    calendarContainer: {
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
    calendar: { borderRadius: 10 },
});

export default ReportCalendar;
