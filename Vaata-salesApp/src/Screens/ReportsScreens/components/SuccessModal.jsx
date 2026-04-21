import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

const { width } = Dimensions.get('window');

const SuccessModal = ({ visible, onClose, onShare, onDownload, message }) => {
    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}>
            <View style={styles.modalOverlay}>
                <View style={styles.modalContainer}>
                    <View style={styles.iconContainer}>
                        <Icon name="check-circle" size={48} color="#E06C0E" />
                    </View>

                    <Text style={styles.title}>Success!</Text>
                    <Text style={styles.message}>
                        {message || "File successfully created. You can now share it."}
                    </Text>

                    <View style={styles.buttonContainer}>
                        <TouchableOpacity
                            style={styles.cancelButton}
                            onPress={onClose}>
                            <Text style={styles.cancelButtonText}>Close</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.shareButton}
                            onPress={onShare}>
                            <Icon name="share-2" size={18} color="#FFF" style={styles.buttonIcon} />
                            <Text style={styles.shareButtonText}>Share Now</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Download Button */}
                    {onDownload && (
                        <TouchableOpacity
                            style={styles.openButton}
                            onPress={onDownload}>
                            <Icon name="download" size={18} color="#E06C0E" style={styles.buttonIcon} />
                            <Text style={styles.openButtonText}>Download</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContainer: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 24,
        width: width - 40,
        maxWidth: 340,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 10,
    },
    iconContainer: {
        marginBottom: 16,
        padding: 12,
        backgroundColor: '#f7efe9ff',
        borderRadius: 50,
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1E293B',
        marginBottom: 8,
    },
    message: {
        fontSize: 15,
        color: '#64748B',
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 22,
    },
    buttonContainer: {
        flexDirection: 'row',
        width: '100%',
        gap: 12,
    },
    cancelButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: '#F1F5F9',
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#64748B',
    },
    shareButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: '#E06C0E',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    buttonIcon: {
        marginRight: 4,
    },
    shareButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    openButton: {
        width: '100%',
        marginTop: 12,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: '#FFF2E8',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        borderWidth: 1,
        borderColor: '#E06C0E',
    },
    openButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#E06C0E',
    },
});

export default SuccessModal;
