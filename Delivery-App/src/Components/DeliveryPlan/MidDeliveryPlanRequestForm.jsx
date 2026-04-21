import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    TextInput,
    ScrollView,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    TouchableWithoutFeedback,
    Keyboard
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import CustomAlert from '../Common/CustomAlert';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API } from '../../Config/api';

export default function MidDeliveryPlanRequestForm({ visible, onClose, onSubmit }) {
    const navigation = useNavigation();
    const [requestType, setRequestType] = useState('Add Order');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);
    const [alertConfig, setAlertConfig] = useState({
        visible: false,
        title: '',
        message: '',
        type: 'info',
    });

    const showAlert = (title, message, type = 'info') => {
        setAlertConfig({ visible: true, title, message, type });
    };

    const hideAlert = () => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
    };

    const handleSubmit = async () => {
        if (!description.trim()) {
            showAlert('Required', 'Please enter the details of your request.', 'warning');
            return;
        }

        setLoading(true);

        try {
            const authToken = await AsyncStorage.getItem('authToken');

            // Get today's date in YYYY-MM-DD format
            const today = new Date();
            const plan_date = today.toISOString().split('T')[0];

            const response = await axios.post(
                API.MID_DELIVERY_PLAN_REQUEST_CREATE,
                {
                    request_type: requestType,
                    description: description.trim(),
                    plan_date: plan_date,
                },
                {
                    headers: {
                        Authorization: `Bearer ${authToken}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.data.success) {
                showAlert('Success', 'Request submitted successfully!', 'success');
                setDescription('');
                setRequestType('Add Order');

                if (onSubmit) {
                    onSubmit({
                        type: requestType,
                        description: description,
                        timestamp: new Date().toISOString()
                    });
                }

                // Close modal and navigate to history after a short delay
                setTimeout(() => {
                    hideAlert();
                    onClose();
                    navigation.navigate('RequestHistory');
                }, 1500);
            } else {
                showAlert('Error', response.data.message || 'Failed to submit request', 'error');
            }
        } catch (error) {
            console.error('Error submitting request:', error);
            showAlert(
                'Error',
                error.response?.data?.message || 'Failed to submit request. Please try again.',
                'error'
            );
        } finally {
            setLoading(false);
        }
    };

    const RequestTypeOption = ({ label, value, icon }) => (
        <TouchableOpacity
            style={[
                styles.typeOption,
                requestType === value && styles.typeOptionSelected
            ]}
            onPress={() => setRequestType(value)}
            activeOpacity={0.7}
        >
            <Ionicons
                name={icon}
                size={20}
                color={requestType === value ? '#E06C0E' : '#666'}
            />
            <Text style={[
                styles.typeText,
                requestType === value && styles.typeTextSelected
            ]}>{label}</Text>
            {requestType === value && (
                <View style={styles.checkIcon}>
                    <Ionicons name="checkmark-circle" size={18} color="#E06C0E" />
                </View>
            )}
        </TouchableOpacity>
    );

    return (
        <Modal
            visible={visible}
            animationType="fade"
            transparent={true}
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    style={styles.modalOverlay}
                >
                    <View style={styles.modalContent}>
                        {/* Header */}
                        {/* Header */}
                        <View style={styles.header}>
                            <View>
                                <Text style={styles.title}>Mid-Delivery Plan Request</Text>
                                <Text style={styles.subtitle}>Submit request for delivery plan update</Text>
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                <TouchableOpacity
                                    onPress={() => {
                                        onClose();
                                        navigation.navigate('RequestHistory');
                                    }}
                                    style={styles.historyButton}
                                >
                                    <MaterialCommunityIcons name="history" size={24} color="#E06C0E" />
                                </TouchableOpacity>
                                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                                    <Ionicons name="close" size={24} color="#666" />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Content */}
                        <ScrollView style={styles.formContainer} contentContainerStyle={{ paddingBottom: 20 }}>
                            <Text style={styles.label}>What do you need to change?</Text>
                            <View style={styles.typeContainer}>
                                <RequestTypeOption label="Add New Order" value="Add Order" icon="add-circle-outline" />
                                <RequestTypeOption label="Remove Order" value="Remove Order" icon="remove-circle-outline" />
                                <RequestTypeOption label="Urgent Task" value="Urgent Task" icon="alert-circle-outline" />
                                <RequestTypeOption label="Other" value="Other" icon="ellipsis-horizontal-circle-outline" />
                            </View>

                            <Text style={styles.label}>Details / Reason</Text>
                            <TextInput
                                style={styles.textArea}
                                placeholder="Describe the order details, reason for change, or specific task info..."
                                placeholderTextColor="#999"
                                multiline={true}
                                numberOfLines={4}
                                value={description}
                                onChangeText={setDescription}
                                textAlignVertical="top"
                            />

                            <View style={styles.infoBox}>
                                <Ionicons name="information-circle-outline" size={20} color="#E06C0E" />
                                <Text style={styles.infoText}>
                                    Your request will be sent to the Logistics team. They will add/remove orders and update your delivery plan.
                                </Text>
                            </View>
                        </ScrollView>

                        {/* Footer Actions */}
                        <View style={styles.footer}>
                            <TouchableOpacity
                                style={styles.cancelButton}
                                onPress={onClose}
                                disabled={loading}
                            >
                                <Text style={styles.cancelButtonText}>Cancel</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                                onPress={handleSubmit}
                                disabled={loading}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#fff" size="small" />
                                ) : (
                                    <>
                                        <Text style={styles.submitButtonText}>Submit Request</Text>
                                        <Ionicons name="send" size={18} color="#fff" style={{ marginLeft: 8 }} />
                                    </>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </TouchableWithoutFeedback>

            <CustomAlert
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                type={alertConfig.type}
                onConfirm={hideAlert}
            />
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        height: '80%',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: -2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
        minHeight: 80,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    subtitle: {
        fontSize: 13,
        color: '#666',
        marginTop: 2,
    },
    closeButton: {
        padding: 8,
        backgroundColor: '#f5f5f5',
        borderRadius: 20,
    },
    historyButton: {
        padding: 8,
        backgroundColor: '#FFF3E0',
        borderRadius: 20,
    },
    backButton: {
        padding: 4,
        marginRight: 8,
    },
    formContainer: {
        padding: 20,
    },
    historyContainer: {
        flex: 1,
        backgroundColor: '#f8f9fa',
    },
    label: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 12,
        marginTop: 8,
    },
    typeContainer: {
        marginBottom: 20,
    },
    typeOption: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: '#f8f9fa',
        borderRadius: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#eee',
    },
    typeOptionSelected: {
        backgroundColor: '#FFF4E6',
        borderColor: '#E06C0E',
    },
    typeText: {
        fontSize: 16,
        color: '#333',
        marginLeft: 12,
        flex: 1,
    },
    typeTextSelected: {
        color: '#E06C0E',
        fontWeight: '600',
    },
    checkIcon: {
        marginLeft: 'auto',
    },
    textArea: {
        backgroundColor: '#f8f9fa',
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 12,
        padding: 16,
        fontSize: 16,
        color: '#333',
        minHeight: 120,
        marginBottom: 20,
    },
    infoBox: {
        flexDirection: 'row',
        backgroundColor: '#E3F2FD',
        padding: 16,
        borderRadius: 12,
        alignItems: 'flex-start',
    },
    infoText: {
        color: '#1565C0',
        flex: 1,
        marginLeft: 10,
        fontSize: 14,
        lineHeight: 20,
    },
    footer: {
        flexDirection: 'row',
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
        backgroundColor: '#fff',
    },
    cancelButton: {
        flex: 1,
        padding: 16,
        borderRadius: 12,
        backgroundColor: '#f5f5f5',
        marginRight: 10,
        alignItems: 'center',
    },
    cancelButtonText: {
        color: '#666',
        fontSize: 16,
        fontWeight: '600',
    },
    submitButton: {
        flex: 2,
        flexDirection: 'row',
        padding: 16,
        borderRadius: 12,
        backgroundColor: '#E06C0E',
        alignItems: 'center',
        justifyContent: 'center',
    },
    submitButtonDisabled: {
        opacity: 0.7,
    },
    submitButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    historyCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
    },
    historyHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    historyTypeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    historyType: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
    },
    historyDesc: {
        fontSize: 14,
        color: '#666',
        marginBottom: 8,
        lineHeight: 20,
    },
    historyDate: {
        fontSize: 12,
        color: '#999',
    },
    emptyHistory: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 100,
    },
    emptyText: {
        fontSize: 16,
        color: '#999',
        marginTop: 10,
    },
});
