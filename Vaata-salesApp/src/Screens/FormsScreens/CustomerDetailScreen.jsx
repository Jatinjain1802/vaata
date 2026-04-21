import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Linking,
    Platform,
    Share,
    Modal,
    RefreshControl,
} from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../../Config/api';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import CustomAlert from '../../Components/Common/CustomAlert';
import { useTranslation } from 'react-i18next';

const CustomerDetailScreen = ({ route, navigation }) => {
    const { customerId } = route.params;
    const [customer, setCustomer] = useState(null);
    const [shops, setShops] = useState([]);
    const [loading, setLoading] = useState(true);
    const [alertConfig, setAlertConfig] = useState({
        visible: false,
        title: '',
        message: '',
        type: 'info',
        onConfirm: null,
    });
    const [callModalVisible, setCallModalVisible] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const { t } = useTranslation();

    useEffect(() => {
        fetchFullDetails();
    }, []);

    const fetchFullDetails = async (isRefresh = false) => {
        try {
            if (!isRefresh) setLoading(true);
            const token = await AsyncStorage.getItem('authToken');

            // 1. Fetch Core & KYC Details (currently getById returns core, but let's assume it has details or we join)
            const customerRes = await axios.get(`${API.BASE_URL}/api/customers/get/${customerId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setCustomer(customerRes.data);

            // 2. Fetch Shops
            const customerCode = customerRes.data.customer_code;
            const shopsRes = await axios.get(API.SHOP_CREATE(customerCode).replace('/create/', '/get/customer/id/'), {
                headers: { Authorization: `Bearer ${token}` }
            });
            setShops(shopsRes.data);

        } catch (error) {
            console.error('Fetch Details Error:', error);
            setAlertConfig({
                visible: true,
                title: t('customerDetails.error'),
                message: t('customerDetails.failedToFetch'),
                type: 'error',
            });
        } finally {
            if (!isRefresh) setLoading(false);
        }
    };

    const onRefresh = React.useCallback(async () => {
        setRefreshing(true);
        await fetchFullDetails(true);
        setRefreshing(false);
    }, []);

    const handleCall = (phoneNumber) => {
        if (!phoneNumber) return;

        // If alternate phone exists, show modal to choose
        if (customer.alternate_phone && customer.alternate_phone.trim() !== '') {
            setCallModalVisible(true);
        } else {
            // Otherwise call directly
            Linking.openURL(`tel:${phoneNumber}`);
        }
    };

    const initiateCall = (number) => {
        setCallModalVisible(false);
        setTimeout(() => {
            Linking.openURL(`tel:${number}`);
        }, 300);
    };

    const handleEmail = (email) => {
        if (!email) return;
        Linking.openURL(`mailto:${email}`);
    };

    const handleLocation = (address) => {
        if (!address) return;
        const url = Platform.select({
            ios: `maps:0,0?q=${address}`,
            android: `geo:0,0?q=${address}`,
        });
        Linking.openURL(url);
    };

    const handleShare = async () => {
        try {
            const message = t('customerDetails.shareMessage', {
                name: customer.name,
                code: customer.customer_code,
                phone: customer.phone,
                email: customer.email,
                address: `${customer.address}, ${customer.city}, ${customer.state}`
            });
            await Share.share({
                message: message,
            });
        } catch (error) {
            console.error('Share error:', error);
        }
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#E06C0E" />
            </View>
        );
    }

    if (!customer) return null;

    const renderDetail = (label, value, icon) => (
        <View style={styles.detailCard}>
            <View style={styles.detailIconContainer}>
                <MaterialCommunityIcons name={icon} size={22} color="#E06C0E" />
            </View>
            <View style={styles.detailTextContainer}>
                <Text style={styles.detailLabel}>{label}</Text>
                <Text style={styles.detailValue}>{value || 'N/A'}</Text>
            </View>
        </View>
    );

    return (
        <View style={styles.mainContainer}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#E06C0E']} />
                }
            >
                {/* Header Profile */}
                <View style={styles.header}>
                    <View style={styles.headerContent}>
                        {/* New Redesign Block */}
                        <View style={styles.profileBlock}>
                            <View style={styles.avatarWrapper}>
                                <View style={styles.avatar}>
                                    <Text style={styles.avatarText}>{customer.name.charAt(0).toUpperCase()}</Text>
                                </View>
                                <View style={[
                                    styles.statusDot,
                                    { backgroundColor: customer.kyc_status === 'verified' ? '#4CAF50' : '#FF9800' }
                                ]} />
                            </View>

                            <Text style={styles.name}>{customer.name}</Text>

                            <View style={styles.idBadge}>
                                <Text style={styles.idBadgeText}>#{customer.customer_code}</Text>
                            </View>

                            <View style={[
                                styles.statusPill,
                                {
                                    backgroundColor: '#fff',
                                    borderColor: customer.kyc_status === 'verified' ? '#4CAF50' : '#FF9800',
                                }
                            ]}>
                                <MaterialCommunityIcons
                                    name={customer.kyc_status === 'verified' ? 'shield-check' : 'alert-circle-outline'}
                                    size={14}
                                    color={customer.kyc_status === 'verified' ? '#4CAF50' : '#FF9800'}
                                    style={{ marginRight: 6 }}
                                />
                                <Text style={[
                                    styles.statusText,
                                    { color: customer.kyc_status === 'verified' ? '#4CAF50' : '#FF9800' }
                                ]}>
                                    {customer.kyc_status?.toUpperCase() || 'PENDING'}
                                </Text>
                            </View>
                        </View>

                        {/* Quick Action Tiles */}

                    </View>
                </View>

                {/* Floating Action Bar */}
                <View style={styles.actionRowContainer}>
                    <View style={styles.actionBar}>
                        <TouchableOpacity style={styles.actionBtn} onPress={() => handleCall(customer.phone)}>
                            <View style={[styles.actionIconContainer, { backgroundColor: '#E06C0E' }]}>
                                <MaterialCommunityIcons name="phone" size={22} color="#fff" />
                            </View>
                            <Text style={styles.actionBtnLabel}>{t('customerDetails.call')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.actionBtn} onPress={() => handleEmail(customer.email)}>
                            <View style={[styles.actionIconContainer, { backgroundColor: '#E06C0E' }]}>
                                <MaterialCommunityIcons name="email" size={22} color="#fff" />
                            </View>
                            <Text style={styles.actionBtnLabel}>{t('customerDetails.email')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.actionBtn} onPress={() => handleLocation(`${customer.address}, ${customer.city}, ${customer.state}`)}>
                            <View style={[styles.actionIconContainer, { backgroundColor: '#E06C0E' }]}>
                                <MaterialCommunityIcons name="map-marker" size={22} color="#fff" />
                            </View>
                            <Text style={styles.actionBtnLabel}>{t('customerDetails.location')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
                            <View style={[styles.actionIconContainer, { backgroundColor: '#E06C0E' }]}>
                                <MaterialCommunityIcons name="share-variant" size={22} color="#fff" />
                            </View>
                            <Text style={styles.actionBtnLabel}>{t('customerDetails.share')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>{t('customerDetails.contactInformation')}</Text>
                    {renderDetail(t('customerDetails.email'), customer.email, 'email-outline')}
                    {renderDetail(t('customerDetails.phone'), customer.phone, 'phone-outline')}
                    {renderDetail(t('customerDetails.alternatePhone'), customer.alternate_phone, 'phone-plus-outline')}
                    {renderDetail(t('customerDetails.address'), `${customer.address}, ${customer.city}, ${customer.state}`, 'map-marker-outline')}
                </View>

                {/* Documents Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>{t('customerDetails.kycDocuments')}</Text>
                    {renderDetail(t('customerDetails.aadhaarNumber'), customer.aadhaar_no, 'card-account-details-outline')}
                    {renderDetail(t('customerDetails.panCard'), customer.pan_card_no, 'card-text-outline')}
                    {renderDetail(t('customerDetails.gstin'), customer.gstin, 'office-building-marker-outline')}
                </View>

                {/* Shops Section */}
                <View style={styles.section}>
                    <View style={styles.sectionHeaderRow}>
                        <Text style={styles.sectionTitle}>{t('customerDetails.registeredShops')} ({shops.length})</Text>
                    </View>
                    {shops.length === 0 ? (
                        <Text style={styles.emptyText}>{t('customerDetails.noShops')}</Text>
                    ) : (
                        shops.map((shop, index) => (
                            <View key={index} style={styles.shopCard}>
                                <View style={styles.shopHeader}>
                                    <MaterialCommunityIcons name="store" size={24} color="#E06C0E" />
                                    <Text style={styles.shopName}>{shop.shop_name}</Text>
                                </View>
                                <Text style={styles.shopAddress}>{shop.shop_address}</Text>
                                <View style={styles.shopFooter}>
                                    <Text style={styles.shopLocation}>{shop.shop_city}, {shop.shop_state}</Text>
                                    <Text style={styles.shopStatus}>{shop.status?.toUpperCase()}</Text>
                                </View>
                            </View>
                        ))
                    )}
                </View>
            </ScrollView>

            <View style={styles.bottomActions}>
                <TouchableOpacity
                    style={styles.editButton}
                    onPress={() => navigation.navigate('CustomerRegistration', { editCustomer: customer })}
                >
                    <MaterialCommunityIcons name="pencil" size={20} color="#fff" />
                    <Text style={styles.editButtonText}>{t('customerDetails.editDetails')}</Text>
                </TouchableOpacity>
            </View>

            <CustomAlert
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                type={alertConfig.type}
                onClose={() => setAlertConfig({ ...alertConfig, visible: false })}
                onConfirm={alertConfig.onConfirm}
            />

            {/* Call Selection Modal */}
            <Modal
                visible={callModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setCallModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setCallModalVisible(false)}
                >
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <View style={[styles.actionIconContainer, { backgroundColor: '#E06C0E', width: 50, height: 50, borderRadius: 25 }]}>
                                <MaterialCommunityIcons name="phone" size={24} color="#fff" />
                            </View>
                            <Text style={styles.modalTitle}>{t('customerDetails.selectNumberToCall')}</Text>
                        </View>

                        <View style={styles.phoneOptionsContainer}>
                            <TouchableOpacity
                                style={styles.phoneOption}
                                onPress={() => initiateCall(customer.phone)}
                            >
                                <View style={styles.phoneIconBg}>
                                    <MaterialCommunityIcons name="phone" size={20} color="#E06C0E" />
                                </View>
                                <View style={styles.phoneTextContainer}>
                                    <Text style={styles.phoneLabel}>{t('customerDetails.primaryNumber')}</Text>
                                    <Text style={styles.phoneNumber}>{customer.phone}</Text>
                                </View>
                                <MaterialCommunityIcons name="chevron-right" size={20} color="#ccc" />
                            </TouchableOpacity>

                            {customer?.alternate_phone && (
                                <TouchableOpacity
                                    style={styles.phoneOption}
                                    onPress={() => initiateCall(customer.alternate_phone)}
                                >
                                    <View style={styles.phoneIconBg}>
                                        <MaterialCommunityIcons name="phone-plus" size={20} color="#E06C0E" />
                                    </View>
                                    <View style={styles.phoneTextContainer}>
                                        <Text style={styles.phoneLabel}>{t('customerDetails.alternateNumber')}</Text>
                                        <Text style={styles.phoneNumber}>{customer.alternate_phone}</Text>
                                    </View>
                                    <MaterialCommunityIcons name="chevron-right" size={20} color="#ccc" />
                                </TouchableOpacity>
                            )}
                        </View>

                        <TouchableOpacity
                            style={styles.cancelButton}
                            onPress={() => setCallModalVisible(false)}
                        >
                            <Text style={styles.cancelButtonText}>{t('customerDetails.cancel')}</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    mainContainer: {
        flex: 1,
        backgroundColor: '#F8F9FA',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollContent: {
        paddingBottom: 100,
    },
    header: {
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingBottom: 70,

        borderBottomLeftRadius: 50,
        borderBottomRightRadius: 50,
        backgroundColor: '#FFF7F2',
        borderTopWidth: 0,
        borderWidth: 1,
        borderColor: '#E06C0E',
    },
    headerContent: {
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    profileBlock: {
        alignItems: 'center',
    },
    avatarWrapper: {
        marginBottom: 15,
    },
    avatar: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#E06C0E',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
    },
    avatarText: {
        fontSize: 42,
        fontWeight: 'bold',
        color: '#E06C0E',
    },
    statusDot: {
        position: 'absolute',
        bottom: 5,
        right: 5,
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 3,
        borderColor: '#fff',
    },
    name: {
        fontSize: 26,
        fontWeight: 'bold',
        color: '#E06C0E',
        textAlign: 'center',
        marginBottom: 5,
    },
    idBadge: {
        backgroundColor: '#fff',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 15,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: 'rgba(224, 108, 14, 0.3)',
    },
    idBadgeText: {
        fontSize: 14,
        color: '#E06C0E',
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    statusPill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1.5,
    },
    statusText: {
        fontSize: 12,
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    actionRowContainer: {
        marginTop: -40,
        paddingHorizontal: 20,
        marginBottom: 10,
    },
    actionBar: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        backgroundColor: '#fff',
        borderRadius: 25,
        paddingVertical: 15,
        borderWidth: 1,
        borderColor: '#E06C0E',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
    },
    actionBtn: {
        alignItems: 'center',
        width: 70,
    },
    actionIconContainer: {
        width: 45,
        height: 45,
        borderRadius: 22.5,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 5,
    },
    actionBtnLabel: {
        fontSize: 11,
        fontWeight: '700',
        color: '#666',
    },
    section: {
        backgroundColor: '#fff',
        marginHorizontal: 15,
        marginVertical: 10,
        padding: 20,
        borderRadius: 25,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#333',
        marginBottom: 20,
        paddingLeft: 5,
        borderLeftWidth: 4,
        borderLeftColor: '#E06C0E',
    },
    detailCard: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 18,
    },
    detailIconContainer: {
        width: 42,
        height: 42,
        borderRadius: 12,
        backgroundColor: '#F8F9FA',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    detailTextContainer: {
        flex: 1,
    },
    detailLabel: {
        fontSize: 12,
        color: '#999',
        fontWeight: '600',
        marginBottom: 3,
    },
    detailValue: {
        fontSize: 15,
        color: '#333',
        fontWeight: '700',
    },
    shopCard: {
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        padding: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    shopHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    shopName: {
        fontSize: 15,
        fontWeight: '700',
        color: '#333',
        marginLeft: 8,
    },
    shopAddress: {
        fontSize: 13,
        color: '#666',
        marginBottom: 8,
    },
    shopFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#EEE',
        paddingTop: 8,
    },
    shopLocation: {
        fontSize: 12,
        color: '#999',
    },
    shopStatus: {
        fontSize: 11,
        fontWeight: '700',
        color: '#4CAF50',
    },
    emptyText: {
        fontSize: 14,
        color: '#999',
        textAlign: 'center',
        paddingVertical: 10,
    },
    bottomActions: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 20,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#EEE',
    },
    editButton: {
        backgroundColor: '#E06C0E',
        flexDirection: 'row',
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
    },
    editButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
        marginLeft: 10,
    },
    editButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
        marginLeft: 10,
    },
    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: '#fff',
        borderRadius: 20,
        width: '100%',
        maxWidth: 340,
        padding: 24,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
        elevation: 10,
    },
    modalHeader: {
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        marginTop: 12,
    },
    phoneOptionsContainer: {
        width: '100%',
        marginBottom: 20,
    },
    phoneOption: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 12,
        padding: 16,
        marginBottom: 10,
    },
    phoneIconBg: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#FFF7F2',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    phoneTextContainer: {
        flex: 1,
    },
    phoneLabel: {
        fontSize: 12,
        color: '#888',
        marginBottom: 2,
    },
    phoneNumber: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
    },
    cancelButton: {
        paddingVertical: 12,
        paddingHorizontal: 30,
        borderRadius: 25,
        backgroundColor: '#f5f5f5',
    },
    cancelButtonText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#666',
    },
});

export default CustomerDetailScreen;
