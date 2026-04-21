import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Modal,
    Platform,
    ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const DownloadModal = ({ visible, onClose, onDownload }) => {
    const [loadingType, setLoadingType] = useState(null);

    const handlePress = async (type) => {
        try {
            setLoadingType(type);
            await onDownload(type);
            onClose();
        } catch (error) {
            console.error(error);
        } finally {
            setLoadingType(null);
        }
    };

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}>
            <TouchableOpacity
                style={styles.modalOverlay}
                activeOpacity={1}
                onPress={onClose}>
                <View style={styles.dropdownContainer} onStartShouldSetResponder={() => true}>
                    <TouchableOpacity
                        style={styles.dropdownItem}
                        disabled={loadingType !== null}
                        onPress={() => handlePress('pdf')}>
                        {loadingType === 'pdf' ? (
                            <ActivityIndicator size="small" color="#E53935" />
                        ) : (
                            <MaterialCommunityIcons name="file-pdf-box" size={22} color="#E53935" />
                        )}
                        <Text style={styles.dropdownItemText}>
                            {loadingType === 'pdf' ? 'Generating PDF...' : 'Share as PDF'}
                        </Text>
                    </TouchableOpacity>
                    <View style={styles.dropdownDivider} />
                    <TouchableOpacity
                        style={styles.dropdownItem}
                        disabled={loadingType !== null}
                        onPress={() => handlePress('excel')}>
                        {loadingType === 'excel' ? (
                            <ActivityIndicator size="small" color="#1D6F42" />
                        ) : (
                            <MaterialCommunityIcons name="file-excel-box" size={22} color="#1D6F42" />
                        )}
                        <Text style={styles.dropdownItemText}>
                            {loadingType === 'excel' ? 'Generating Excel...' : 'Share as Excel'}
                        </Text>
                    </TouchableOpacity>
                    <View style={styles.dropdownDivider} />
                    <TouchableOpacity
                        style={styles.dropdownItem}
                        disabled={loadingType !== null}
                        onPress={() => handlePress('csv')}>
                        {loadingType === 'csv' ? (
                            <ActivityIndicator size="small" color="#0277BD" />
                        ) : (
                            <MaterialCommunityIcons name="file-delimited" size={22} color="#0277BD" />
                        )}
                        <Text style={styles.dropdownItemText}>
                            {loadingType === 'csv' ? 'Generating CSV...' : 'Share as CSV'}
                        </Text>
                    </TouchableOpacity>
                </View>
            </TouchableOpacity>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-start',
        alignItems: 'flex-end',
        paddingTop: Platform.OS === 'ios' ? 60 : 50,
        paddingRight: 16,
    },
    dropdownContainer: {
        backgroundColor: '#fff',
        borderRadius: 12,
        paddingVertical: 8,
        minWidth: 180,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        // elevation: 5,
    },
    dropdownItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        gap: 12,
    },
    dropdownItemText: {
        fontSize: 14,
        color: '#333',
        fontWeight: '500',
    },
    dropdownDivider: {
        height: 1,
        backgroundColor: '#E0E0E0',
        marginHorizontal: 8,
    },
});

export default DownloadModal;
