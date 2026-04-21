import React, { useState, useEffect } from 'react'
import {
    View,
    ScrollView,
    TouchableOpacity,
    Text,
    StyleSheet,
    TextInput,
    ActivityIndicator,
} from 'react-native'
import axios from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { API } from '../../Config/api'
import Toast from 'react-native-toast-message';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'
import { getUserInfo } from '../../utils/getUserInfo'
import { Dropdown } from 'react-native-element-dropdown'
import { activityLogger } from '../../utils/activityLogger';
import CustomAlert from '../Common/CustomAlert';
import { useTranslation } from 'react-i18next';
import locationService from '../../services/locationService';


const INDIAN_STATES = [
    { label: 'Andhra Pradesh', value: 'Andhra Pradesh' },
    { label: 'Arunachal Pradesh', value: 'Arunachal Pradesh' },
    { label: 'Assam', value: 'Assam' },
    { label: 'Bihar', value: 'Bihar' },
    { label: 'Chhattisgarh', value: 'Chhattisgarh' },
    { label: 'Goa', value: 'Goa' },
    { label: 'Gujarat', value: 'Gujarat' },
    { label: 'Haryana', value: 'Haryana' },
    { label: 'Himachal Pradesh', value: 'Himachal Pradesh' },
    { label: 'Jharkhand', value: 'Jharkhand' },
    { label: 'Karnataka', value: 'Karnataka' },
    { label: 'Kerala', value: 'Kerala' },
    { label: 'Madhya Pradesh', value: 'Madhya Pradesh' },
    { label: 'Maharashtra', value: 'Maharashtra' },
    { label: 'Manipur', value: 'Manipur' },
    { label: 'Meghalaya', value: 'Meghalaya' },
    { label: 'Mizoram', value: 'Mizoram' },
    { label: 'Nagaland', value: 'Nagaland' },
    { label: 'Odisha', value: 'Odisha' },
    { label: 'Punjab', value: 'Punjab' },
    { label: 'Rajasthan', value: 'Rajasthan' },
    { label: 'Sikkim', value: 'Sikkim' },
    { label: 'Tamil Nadu', value: 'Tamil Nadu' },
    { label: 'Telangana', value: 'Telangana' },
    { label: 'Tripura', value: 'Tripura' },
    { label: 'Uttar Pradesh', value: 'Uttar Pradesh' },
    { label: 'Uttarakhand', value: 'Uttarakhand' },
    { label: 'West Bengal', value: 'West Bengal' },
    { label: 'Andaman and Nicobar Islands', value: 'Andaman and Nicobar Islands' },
    { label: 'Chandigarh', value: 'Chandigarh' },
    { label: 'Dadra and Nagar Haveli and Daman and Diu', value: 'Dadra and Nagar Haveli and Daman and Diu' },
    { label: 'Delhi', value: 'Delhi' },
    { label: 'Jammu and Kashmir', value: 'Jammu and Kashmir' },
    { label: 'Ladakh', value: 'Ladakh' },
    { label: 'Lakshadweep', value: 'Lakshadweep' },
    { label: 'Puducherry', value: 'Puducherry' },
];

const AddCustomer = ({ onSuccess, customerData }) => {
    const { t } = useTranslation();
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        state: '',
        city: '',
        address: '',
        refer_by: '',
        aadhaar_no: '',
        pan_card_no: '',
        gstin: '',
        alternate_phone: '',
        postal_code: '',
        country: 'India',
    })

    const [shops, setShops] = useState([
        { shop_name: '', shop_address: '', shop_city: '', shop_state: '', shop_postal_code: '' }
    ])

    const [loading, setLoading] = useState(false);
    const [fetchingShops, setFetchingShops] = useState(false);
    const [alertConfig, setAlertConfig] = useState({
        visible: false,
        title: '',
        message: '',
        type: 'info',
        onConfirm: null,
        confirmText: 'OK',
        cancelText: 'Cancel'
    });
    const [isLocating, setIsLocating] = useState(false);

    useEffect(() => {
        const loadInitialData = async () => {
            if (customerData) {
                // If editing, pre-fill with existing data
                setFormData({
                    name: customerData.name || '',
                    email: customerData.email || '',
                    phone: customerData.phone || '',
                    state: customerData.state || '',
                    city: customerData.city || '',
                    address: customerData.address || '',
                    refer_by: customerData.refer_by || '',
                    aadhaar_no: customerData.aadhaar_no || '',
                    pan_card_no: customerData.pan_card_no || '',
                    gstin: customerData.gstin || '',
                    alternate_phone: customerData.alternate_phone || '',
                });

                // Fetch shops for existing customer
                fetchExistingShops(customerData.customer_code);
            } else {
                // If creating, get employee name for refer_by
                const userInfo = await getUserInfo();
                if (userInfo.id) {
                    setFormData(prev => ({ ...prev, refer_by: userInfo.id }));
                }
            }
        };
        loadInitialData();
    }, [customerData]);

    const fetchExistingShops = async (customerCode) => {
        try {
            setFetchingShops(true);
            const token = await AsyncStorage.getItem('authToken');
            // Using the endpoint helper created in previous turns
            const url = API.SHOP_CREATE(customerCode).replace('/create/', '/get/customer/id/');
            const response = await axios.get(url, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (response.data && response.data.length > 0) {
                setShops(response.data);
            } else {
                setShops([{ shop_name: '', shop_address: '', shop_city: '', shop_state: '', shop_postal_code: '' }]);
            }
        } catch (error) {
            console.error('Error fetching shops:', error);
        } finally {
            setFetchingShops(false);
        }
    };

    const handleGetLocation = async () => {
        try {
            setIsLocating(true);
            const position = await locationService.getCurrentLocation();
            const { latitude, longitude } = position;

            const GOOGLE_MAPS_API_KEY = 'AIzaSyDxSWNcHsMAJw5RAwNV1AX_eTNwFSY4MvI';
            const response = await axios.get(
                `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${GOOGLE_MAPS_API_KEY}`
            );

            if (response.data.results && response.data.results.length > 0) {
                const addressComponents = response.data.results[0].address_components;
                const fullAddress = response.data.results[0].formatted_address;

                let city = '';
                let state = '';
                let postalCode = '';
                let country = '';

                // First pass: Identify administrative components
                addressComponents.forEach(component => {
                    const types = component.types;
                    if (types.includes('locality')) {
                        city = component.long_name;
                    } else if (types.includes('administrative_area_level_2')) {
                        city = city || component.long_name;
                    }

                    if (types.includes('administrative_area_level_1')) {
                        state = component.long_name;
                    }
                    if (types.includes('postal_code')) {
                        postalCode = component.long_name;
                    }
                    if (types.includes('country')) {
                        country = component.long_name;
                    }
                });

                // Second pass: Build street address by excluding administrative levels and identified names
                const excludeTypes = [
                    'locality',
                    'administrative_area_level_1',
                    'administrative_area_level_2',
                    'administrative_area_level_3',
                    'administrative_area_level_4',
                    'administrative_area_level_5',
                    'country',
                    'postal_code'
                ];

                let streetAddressParts = [];
                addressComponents.forEach(component => {
                    const types = component.types;
                    const isExcludedType = types.some(t => excludeTypes.includes(t));
                    const componentName = component.long_name.toLowerCase();

                    // Also exclude if it matches city/state text (case insensitive)
                    const isCityName = city && componentName === city.toLowerCase();
                    const isStateName = state && componentName === state.toLowerCase();
                    const isCountryName = country && componentName === country.toLowerCase();

                    if (!isExcludedType && !isCityName && !isStateName && !isCountryName) {
                        streetAddressParts.push(component.short_name || component.long_name);
                    }
                });

                const specificAddress = streetAddressParts.join(', ');

                // Find matching state from INDIAN_STATES
                const matchedState = INDIAN_STATES.find(s =>
                    s.label.toLowerCase() === state.toLowerCase() ||
                    state.toLowerCase().includes(s.label.toLowerCase())
                );

                setFormData(prev => ({
                    ...prev,
                    address: specificAddress || response.data.results[0].formatted_address,
                    city: city,
                    state: matchedState ? matchedState.value : state,
                    postal_code: postalCode,
                    country: country || 'India',
                }));

                // Auto-fill first shop if empty
                if (shops.length === 1 && !shops[0].shop_name) {
                    const updatedShops = [...shops];
                    updatedShops[0].shop_address = specificAddress || response.data.results[0].formatted_address;
                    updatedShops[0].shop_city = city;
                    updatedShops[0].shop_state = matchedState ? matchedState.value : state;
                    updatedShops[0].shop_postal_code = postalCode;
                    setShops(updatedShops);
                }

                Toast.show({
                    type: 'success',
                    text1: t('customerRegistration.locationSuccess'),
                    text2: t('customerRegistration.locationSuccessMsg'),
                });
            }
        } catch (error) {
            console.error('Location Error:', error);
            setAlertConfig({
                visible: true,
                title: t('customerRegistration.locationError'),
                message: t('customerRegistration.locationErrorMsg'),
                type: 'error',
            });
        } finally {
            setIsLocating(false);
        }
    };

    const handleInputChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }))
    }

    const handleShopChange = (index, field, value) => {
        const updatedShops = [...shops]
        updatedShops[index][field] = value
        setShops(updatedShops)
    }

    const addShop = () => {
        setShops([...shops, { shop_name: '', shop_address: '', shop_city: '', shop_state: '', shop_postal_code: '' }])
    }

    const removeShop = async (index) => {
        if (shops.length > 1) {
            const shopToRemove = shops[index];
            if (shopToRemove.id) {
                // If shop exists in DB, ask for confirmation
                setAlertConfig({
                    visible: true,
                    title: t('deleteModal.confirmTitle'),
                    message: t('deleteModal.confirmMessage'),
                    type: 'warning',
                    confirmText: t('deleteModal.delete'),
                    cancelText: t('deleteModal.cancel'),
                    onConfirm: async () => {
                        try {
                            const token = await AsyncStorage.getItem('authToken');
                            await axios.delete(`${API.BASE_URL}/api/shops/delete/${shopToRemove.id}`, {
                                headers: { Authorization: `Bearer ${token}` }
                            });
                            setShops(shops.filter((_, i) => i !== index));
                            Toast.show({ type: 'success', text1: t('deleteModal.deletedSuccess'), text2: t('deleteModal.deletedSuccess') });
                        } catch (error) {
                            setAlertConfig({
                                visible: true,
                                title: t('deleteModal.deleteFailed'),
                                message: t('deleteModal.deleteFailed'),
                                type: 'error',
                            });
                        }
                    }
                });
            } else {
                const updatedShops = shops.filter((_, i) => i !== index)
                setShops(updatedShops)
            }
        }
    }

    const handleSubmit = async () => {
        if (!formData.name || !formData.email || !formData.phone) {
            setAlertConfig({
                visible: true,
                title: t('customerRegistration.error'),
                message: t('customerRegistration.validationError'),
                type: 'error',
            });
            return;
        }

        // Validate shops
        const invalidShop = shops.find(s => !s.shop_name.trim());
        if (invalidShop) {
            setAlertConfig({
                visible: true,
                title: 'Error',
                message: 'Every shop must have a name',
                type: 'error',
            });
            return;
        }

        try {
            setLoading(true);
            const token = await AsyncStorage.getItem('authToken');

            let finalCustomerCode = customerData?.customer_code;

            if (customerData) {
                // UPDATE MODE - Customer Core
                await axios.put(API.CUSTOMER_UPDATE(customerData.id), formData, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                // Log activity after successful customer update
                activityLogger.logCustomerUpdated(formData.name);

                // In update mode, shops might be complex. 
                // A simple approach is to call the bulk create which handles additions
                // or we could have a sync shops API. 
                // For now, let's use the bulk-create for ANY new/updated shops.
                // Note: The backend bulk-create doesn't delete missing ones. 
                // Ideally, we'd need a 'Sync' endpoint.

                Toast.show({
                    type: 'success',
                    text1: t('customerRegistration.update'),
                    text2: t('customerRegistration.updateSuccessMsg'),
                });
            } else {
                // CREATE MODE
                const customerResponse = await axios.post(API.CUSTOMER_CREATE, formData, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                finalCustomerCode = customerResponse.data.customerCode;

                // Log activity after successful customer creation
                activityLogger.logCustomerCreated(formData.name);
            }

            // Common logic for Details (KYC)
            const detailsPayload = {
                customer_id: finalCustomerCode,
                aadhaar_no: formData.aadhaar_no,
                pan_card_no: formData.pan_card_no,
                gstin: formData.gstin,
                alternate_phone: formData.alternate_phone,
            };

            // Common logic for Details (KYC) - Using UPDATE endpoint as it handles UPSERT
            try {
                await axios.put(API.CUSTOMER_DETAILS_UPDATE(finalCustomerCode), detailsPayload, {
                    headers: { Authorization: `Bearer ${token}` },
                });
            } catch (e) { console.log('Details upsert error ignored'); }

            // Sync Shops (Bulk Create/Update)
            const shopsToSync = shops.map(shop => ({
                ...shop,
                shop_address: shop.shop_address || formData.address,
                shop_city: shop.shop_city || formData.city,
                shop_state: shop.shop_state || formData.state,
                owner_name: formData.name,
                phone: formData.phone,
                email: formData.email,
            }));

            try {
                await axios.post(API.SHOP_BULK_CREATE(finalCustomerCode), { shops: shopsToSync }, {
                    headers: { Authorization: `Bearer ${token}` },
                });
            } catch (shopError) {
                console.error('Error syncing shops:', shopError);
            }

            if (!customerData) {
                Toast.show({
                    type: 'success',
                    text1: t('customerRegistration.success'),
                    text2: t('customerRegistration.successMsg'),
                });
            }

            if (onSuccess) onSuccess();
        } catch (error) {
            console.error('Submit Error:', error);
            setAlertConfig({
                visible: true,
                title: t('customerRegistration.error'),
                message: error.response?.data?.message || t('customerRegistration.errorMsg'),
                type: 'error',
            });
        } finally {
            setLoading(false);
        }
    }

    const renderInput = (label, value, field, placeholder, keyboardType = 'default') => (
        <View style={styles.inputGroup}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
                style={styles.input}
                value={value}
                onChangeText={(text) => handleInputChange(field, text)}
                placeholder={placeholder}
                placeholderTextColor="#999"
                keyboardType={keyboardType}
            />
        </View>
    )

    const renderShopInput = (label, value, index, field, placeholder, keyboardType = 'default') => (
        <View style={styles.inputGroup}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
                style={styles.input}
                value={value}
                onChangeText={(text) => handleShopChange(index, field, text)}
                placeholder={placeholder}
                placeholderTextColor="#999"
                keyboardType={keyboardType}
            />
        </View>
    )

    return (
        <View style={styles.MainContainer}>
            <ScrollView
                contentContainerStyle={styles.container}
                showsVerticalScrollIndicator={false}>

                {/* Customer Section */}
                <View style={styles.sectionHeader}>
                    <MaterialCommunityIcons
                        name={customerData ? "account-edit" : "account-plus"}
                        size={24}
                        color="#E06C0E"
                    />
                    <Text style={styles.sectionTitle}>
                        {customerData ? t('customerRegistration.update') : t('customerRegistration.createCustomer')}
                    </Text>
                </View>

                {renderInput(t('customerRegistration.personalDetails'), formData.name, 'name', t('customerRegistration.enterName'))}
                {renderInput(t('customerRegistration.email'), formData.email, 'email', t('customerRegistration.emailPlaceholder'), 'email-address')}
                {renderInput(t('customerRegistration.phone'), formData.phone, 'phone', t('customerRegistration.phonePlaceholder'), 'phone-pad')}

                <TouchableOpacity
                    style={styles.getLocationBtn}
                    onPress={handleGetLocation}
                    disabled={isLocating}
                >
                    {isLocating ? (
                        <ActivityIndicator size="small" color="#E06C0E" />
                    ) : (
                        <>
                            <MaterialCommunityIcons name="map-marker-radius" size={20} color="#E06C0E" />
                            <Text style={styles.getLocationText}>{t('customerRegistration.getLocation')}</Text>
                        </>
                    )}
                </TouchableOpacity>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>{t('customerRegistration.state')}</Text>
                    <Dropdown
                        style={styles.dropdown}
                        placeholderStyle={styles.placeholderStyle}
                        selectedTextStyle={styles.selectedTextStyle}
                        inputSearchStyle={styles.inputSearchStyle}
                        data={INDIAN_STATES}
                        search
                        maxHeight={300}
                        labelField="label"
                        valueField="value"
                        placeholder={t('customerRegistration.state')}
                        searchPlaceholder={t('customerRegistration.searchState')}
                        value={formData.state}
                        onChange={item => handleInputChange('state', item.value)}
                        containerStyle={styles.dropdownContainer}
                        itemTextStyle={styles.itemText}
                    />
                </View>

                {renderInput(t('customerRegistration.city'), formData.city, 'city', t('customerRegistration.city'))}
                {renderInput(t('customerRegistration.postalCode'), formData.postal_code, 'postal_code', t('customerRegistration.enterPostalCode'), 'numeric')}
                {renderInput(t('customerRegistration.country'), formData.country, 'country', t('customerRegistration.country'))}
                {renderInput(t('customerRegistration.address'), formData.address, 'address', t('customerRegistration.enterAddress'))}

                {/* KYC Section */}
                <View style={[styles.sectionHeader, { marginTop: 20 }]}>
                    <MaterialCommunityIcons name="shield-check" size={24} color="#E06C0E" />
                    <Text style={styles.sectionTitle}>{t('customerRegistration.documents')}</Text>
                </View>
                {renderInput(t('customerRegistration.aadhaar'), formData.aadhaar_no, 'aadhaar_no', t('customerRegistration.enterAadhaar'), 'numeric')}
                {renderInput(t('customerRegistration.pan'), formData.pan_card_no, 'pan_card_no', t('customerRegistration.enterPan'))}
                {renderInput(t('customerRegistration.gstin'), formData.gstin, 'gstin', t('customerRegistration.enterGstin'))}
                {renderInput(t('customerRegistration.alternatePhone'), formData.alternate_phone, 'alternate_phone', t('customerRegistration.phonePlaceholder'), 'phone-pad')}

                {/* Shops Section */}
                <View style={[styles.sectionHeader, { marginTop: 30, justifyContent: 'space-between' }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <MaterialCommunityIcons name="store-plus" size={24} color="#E06C0E" />
                        <Text style={styles.sectionTitle}>{t('customerRegistration.shopDetails')}</Text>
                    </View>
                    <TouchableOpacity onPress={addShop} style={styles.addShopBtn}>
                        <MaterialCommunityIcons name="plus-circle" size={20} color="#E06C0E" />
                        <Text style={styles.addShopText}>{t('customerRegistration.addShop')}</Text>
                    </TouchableOpacity>
                </View>

                {fetchingShops ? (
                    <ActivityIndicator size="small" color="#E06C0E" />
                ) : (
                    shops.map((shop, index) => (
                        <View key={index} style={styles.shopCard}>
                            <View style={styles.shopCardHeader}>
                                <Text style={styles.shopCountText}>Shop #{index + 1}</Text>
                                {shops.length > 1 && (
                                    <TouchableOpacity onPress={() => removeShop(index)}>
                                        <MaterialCommunityIcons name="delete-outline" size={22} color="#FF5252" />
                                    </TouchableOpacity>
                                )}
                            </View>

                            {renderShopInput(t('customerRegistration.shopName'), shop.shop_name, index, 'shop_name', t('customerRegistration.enterShopName'))}
                            {renderShopInput(t('customerRegistration.city'), shop.shop_city, index, 'shop_city', t('customerRegistration.city'))}

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>{t('customerRegistration.state')}</Text>
                                <Dropdown
                                    style={styles.dropdown}
                                    placeholderStyle={styles.placeholderStyle}
                                    selectedTextStyle={styles.selectedTextStyle}
                                    data={INDIAN_STATES}
                                    maxHeight={250}
                                    labelField="label"
                                    valueField="value"
                                    placeholder={t('customerRegistration.state')}
                                    value={shop.shop_state}
                                    onChange={item => handleShopChange(index, 'shop_state', item.value)}
                                    containerStyle={styles.dropdownContainer}
                                />
                            </View>
                            {renderShopInput(t('customerRegistration.postalCode'), shop.shop_postal_code, index, 'shop_postal_code', t('customerRegistration.enterPostalCode'), 'numeric')}
                            {renderShopInput(t('customerRegistration.address'), shop.shop_address, index, 'shop_address', t('customerRegistration.enterAddress'))}
                        </View>
                    ))
                )}
            </ScrollView>

            <View style={styles.fixedButtonContainer}>
                <TouchableOpacity
                    style={[styles.submitButton, loading && { opacity: 0.7 }]}
                    onPress={handleSubmit}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator size="small" color="#fff" />
                    ) : (
                        <Text style={styles.submitButtonText}>
                            {customerData ? t('customerRegistration.saveChanges') : t('customerRegistration.submit')}
                        </Text>
                    )}
                </TouchableOpacity>
            </View>


            <CustomAlert
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                type={alertConfig.type}
                confirmText={alertConfig.confirmText}
                cancelText={alertConfig.cancelText}
                onConfirm={alertConfig.onConfirm}
                onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    MainContainer: {
        flex: 1,
        backgroundColor: '#fff',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        overflow: 'hidden',
    },
    container: {
        padding: 20,
        paddingBottom: 120,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
        marginLeft: 10,
    },
    getLocationBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFF2E8',
        paddingVertical: 12,
        borderRadius: 12,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#FFD8BF',
        borderStyle: 'dashed',
    },
    getLocationText: {
        color: '#E06C0E',
        fontWeight: '600',
        marginLeft: 8,
        fontSize: 15,
    },
    inputGroup: {
        marginBottom: 16,
    },
    label: {
        fontSize: 14,
        color: '#666',
        marginBottom: 8,
        fontWeight: '500',
    },
    input: {
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 12,
        padding: 12,
        fontSize: 16,
        color: '#333',
    },
    dropdown: {
        height: 50,
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 12,
        paddingHorizontal: 12,
    },
    placeholderStyle: {
        fontSize: 16,
        color: '#999',
    },
    selectedTextStyle: {
        fontSize: 16,
        color: '#333',
    },
    inputSearchStyle: {
        height: 40,
        fontSize: 16,
        borderRadius: 8,
    },
    dropdownContainer: {
        borderRadius: 12,
        marginTop: 4,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    itemText: {
        fontSize: 16,
        color: '#333',
    },
    addShopBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF2E8',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
    },
    addShopText: {
        color: '#E06C0E',
        fontWeight: '600',
        marginLeft: 4,
        fontSize: 13,
    },
    shopCard: {
        backgroundColor: '#FAFAFA',
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#EEE',
    },
    shopCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#EEE',
        paddingBottom: 8,
    },
    shopCountText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#E06C0E',
    },
    fixedButtonContainer: {
        position: 'absolute',
        bottom: 20,
        left: 20,
        right: 20,
        backgroundColor: '#fff',
        paddingTop: 10,
    },
    submitButton: {
        backgroundColor: '#E06C0E',
        paddingVertical: 16,
        borderRadius: 50,
        alignItems: 'center',
    },
    submitButtonText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 18,
    },
})

export default AddCustomer
