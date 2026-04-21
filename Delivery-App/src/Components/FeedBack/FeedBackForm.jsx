import React, { useState } from 'react';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    TextInput,
    Dimensions,
    Platform,
    SafeAreaView,
    ActivityIndicator
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const { width } = Dimensions.get('window');

const StarRating = ({ rating, onRatingChange, maxStars = 5, size = 32, color = '#FFD700', error }) => {
    return (
        <View>
            <View style={styles.starContainer}>
                {[...Array(maxStars)].map((_, index) => {
                    const value = index + 1;
                    return (
                        <TouchableOpacity
                            key={index}
                            onPress={() => onRatingChange(value)}
                            activeOpacity={0.7}
                        >
                            <Ionicons
                                name={value <= rating ? 'star' : 'star-outline'}
                                size={size}
                                color={value <= rating ? color : (error ? '#FF4444' : '#C4C4C4')}
                                style={{ marginHorizontal: 4 }}
                            />
                        </TouchableOpacity>
                    );
                })}
            </View>
            {error && <Text style={styles.errorText}>Required</Text>}
        </View>
    );
};

const SectionHeader = ({ title, icon }) => (
    <View style={styles.sectionHeader}>
        <View style={styles.sectionHeaderIcon}>
            <MaterialCommunityIcons name={icon} size={20} color="#E06C0E" />
        </View>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={styles.divider} />
    </View>
);

const Label = ({ text, required }) => (
    <Text style={styles.label}>
        {text} {required && <Text style={styles.required}>*</Text>}
    </Text>
);

export default function FeedBackForm({ visible, onClose, onSubmit, shopName, shopAddress, shopOwner, loading }) {
    // Shop Ratings State
    const [purchaseFreq, setPurchaseFreq] = useState(0); // 1-5 scale representation of frequency? Or just stars? User said "Frequency of purchase". Let's use stars for now as a "Frequency Score" or maybe a picker. Let's use Stars for simplicity in UI unless specific options given. "System to rate... on a variety of parameters". Ratings usually implies score.
    const [marketingUpkeep, setMarketingUpkeep] = useState(0);
    const [effortSelling, setEffortSelling] = useState(0);
    const [quantitySold, setQuantitySold] = useState(''); // 'High Sale', 'Medium Sale', 'Low Sale'

    // Area Ratings State
    const [visitConversion, setVisitConversion] = useState(0);
    const [shopsOrdering, setShopsOrdering] = useState(0);
    const [repeatOrderRate, setRepeatOrderRate] = useState(0);
    const [priceSensitivity, setPriceSensitivity] = useState(0); // 1 (Price Sensitive) - 5 (Quality Focused)
    const [comments, setComments] = useState('');
    const [errors, setErrors] = useState({});

    const validate = () => {
        const newErrors = {};
        if (purchaseFreq === 0) newErrors.purchaseFreq = true;
        if (marketingUpkeep === 0) newErrors.marketingUpkeep = true;
        if (effortSelling === 0) newErrors.effortSelling = true;
        if (quantitySold === '') newErrors.quantitySold = true;
        if (visitConversion === 0) newErrors.visitConversion = true;
        if (shopsOrdering === 0) newErrors.shopsOrdering = true;
        if (repeatOrderRate === 0) newErrors.repeatOrderRate = true;
        if (priceSensitivity === 0) newErrors.priceSensitivity = true;

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = () => {
        if (!validate()) {
            return;
        }

        // Construct feedback object
        const feedbackData = {
            shopRatings: {
                purchaseFrequencyScore: purchaseFreq,
                marketingUpkeepScore: marketingUpkeep,
                salesEffortScore: effortSelling,
                quantitySold: quantitySold,
            },
            areaRatings: {
                conversionRateScore: visitConversion,
                orderingFrequencyScore: shopsOrdering,
                repeatOrderScore: repeatOrderRate,
                priceSensitivityScore: priceSensitivity,
            },
            comments: comments,
            shop_name: shopName,
        };

        onSubmit(feedbackData);
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContainer}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View>
                            <Text style={styles.headerTitle}>Visit Feedback</Text>
                            <Text style={styles.headerShopName}>{shopName || 'Shop Checkout'}</Text>
                            {shopAddress && (
                                <View style={styles.detailRow}>
                                    <Ionicons name="location-outline" size={14} color="#666" />
                                    <Text style={styles.headerDetail} numberOfLines={1}>{shopAddress}</Text>
                                </View>
                            )}
                            {shopOwner && (
                                <View style={styles.detailRow}>
                                    <Ionicons name="person-outline" size={14} color="#666" />
                                    <Text style={styles.headerDetail}>Owner: {shopOwner}</Text>
                                </View>
                            )}
                        </View>
                    </View>

                    <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                        <Text style={styles.introText}>
                            Please rate the shop and area performance based on your visit.
                        </Text>

                        {/* Shop Ratings Section */}
                        <SectionHeader title="Shop Performance" icon="store" />

                        <View style={styles.fieldContainer}>
                            <Label text="Purchase Frequency (VSPL to Customer)" required />
                            <Text style={styles.helperText}>Rate the frequency of orders</Text>
                            <StarRating rating={purchaseFreq} onRatingChange={(val) => { setPurchaseFreq(val); setErrors({ ...errors, purchaseFreq: false }); }} error={errors.purchaseFreq} />
                        </View>

                        <View style={styles.fieldContainer}>
                            <Label text="Marketing Collaterals Upkeep" required />
                            <Text style={styles.helperText}>How well are posters/standees displayed?</Text>
                            <StarRating rating={marketingUpkeep} onRatingChange={(val) => { setMarketingUpkeep(val); setErrors({ ...errors, marketingUpkeep: false }); }} error={errors.marketingUpkeep} />
                        </View>

                        <View style={styles.fieldContainer}>
                            <Label text="Sales Effort for Products" required />
                            <Text style={styles.helperText}>Effort put by shop to sell our products</Text>
                            <StarRating rating={effortSelling} onRatingChange={(val) => { setEffortSelling(val); setErrors({ ...errors, effortSelling: false }); }} error={errors.effortSelling} />
                        </View>

                        <View style={styles.fieldContainer}>
                            <Label text="Quantity Sold to End Customer" required />
                            <View style={styles.selectionContainer}>
                                {['High Sale', 'Medium Sale', 'Low Sale'].map((option) => (
                                    <TouchableOpacity
                                        key={option}
                                        style={[
                                            styles.selectionButton,
                                            quantitySold === option && styles.selectionButtonActive,
                                            errors.quantitySold && !quantitySold && { borderColor: '#FF4444' }
                                        ]}
                                        onPress={() => { setQuantitySold(option); setErrors({ ...errors, quantitySold: false }); }}
                                    >
                                        <Text style={[
                                            styles.selectionButtonText,
                                            quantitySold === option && styles.selectionButtonTextActive,
                                            errors.quantitySold && !quantitySold && { color: '#FF4444' }
                                        ]}>
                                            {option}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                            {errors.quantitySold && <Text style={styles.errorText}>Required</Text>}
                        </View>

                        {/* Area Ratings Section */}
                        <SectionHeader title="Area Analysis" icon="map-marker-radius" />

                        <View style={styles.fieldContainer}>
                            <Label text="Visits vs Conversion Rate" required />
                            <Text style={styles.helperText}>Rate the conversion efficiency in this area</Text>
                            <StarRating rating={visitConversion} onRatingChange={(val) => { setVisitConversion(val); setErrors({ ...errors, visitConversion: false }); }} error={errors.visitConversion} />
                        </View>

                        <View style={styles.fieldContainer}>
                            <Label text="Ordering/Reordering Frequency" required />
                            <Text style={styles.helperText}>How often do shops in this area order?</Text>
                            <StarRating rating={shopsOrdering} onRatingChange={(val) => { setShopsOrdering(val); setErrors({ ...errors, shopsOrdering: false }); }} error={errors.shopsOrdering} />
                        </View>

                        <View style={styles.fieldContainer}>
                            <Label text="Repeat Order Rate" required />
                            <Text style={styles.helperText}>Consistency of repeat business</Text>
                            <StarRating rating={repeatOrderRate} onRatingChange={(val) => { setRepeatOrderRate(val); setErrors({ ...errors, repeatOrderRate: false }); }} error={errors.repeatOrderRate} />
                        </View>

                        <View style={styles.fieldContainer}>
                            <Label text="Price Sensitivity" required />
                            <Text style={styles.helperText}>1 = Highly Price Sensitive (Unbranded preferred)</Text>
                            <Text style={styles.helperText}>5 = Quality Focused (Branded preferred)</Text>
                            <StarRating
                                rating={priceSensitivity}
                                onRatingChange={(val) => { setPriceSensitivity(val); setErrors({ ...errors, priceSensitivity: false }); }}
                                color="#2196F3"
                                error={errors.priceSensitivity}
                            />
                            <View style={styles.scaleLabels}>
                                <Text style={styles.scaleLabel}>Unbranded</Text>
                                <Text style={styles.scaleLabel}>Branded</Text>
                            </View>
                        </View>

                        <View style={styles.fieldContainer}>
                            <Label text="Additional Comments" />
                            <View style={[styles.inputWrapper, { height: 100 }]}>
                                <TextInput
                                    style={[styles.input, { height: '100%', textAlignVertical: 'top', paddingTop: 10 }]}
                                    placeholder="Write something here..."
                                    placeholderTextColor="#999"
                                    multiline={true}
                                    value={comments}
                                    onChangeText={setComments}
                                />
                            </View>
                        </View>

                    </ScrollView>

                    {/* Footer Actions */}
                    <View style={styles.footer}>
                        <TouchableOpacity
                            style={[styles.submitButton, loading && { opacity: 0.7 }]}
                            onPress={handleSubmit}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#fff" size="small" />
                            ) : (
                                <>
                                    <Text style={styles.submitButtonText}>Submit Feedback</Text>
                                    <Ionicons name="arrow-forward" size={18} color="#fff" />
                                </>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        height: '92%', // Takes up most of the screen
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 5,
    },
    header: {
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
        textAlign: 'center',
        marginBottom: 10,
    },
    headerShopName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#E06C0E',
        marginTop: 4,
        marginBottom: 4,
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 2,
        gap: 4,
    },
    headerDetail: {
        fontSize: 13,
        color: '#666',
        flex: 1,
    },
    content: {
        flex: 1,
        padding: 20,
    },
    introText: {
        fontSize: 14,
        color: '#666',
        marginBottom: 20,
        lineHeight: 20,
        backgroundColor: '#F8F9FA',
        padding: 12,
        borderRadius: 8,
        borderLeftWidth: 3,
        borderLeftColor: '#E06C0E',
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
        marginTop: 10,
    },
    sectionHeaderIcon: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(224, 108, 14, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#E06C0E',
        marginRight: 10,
    },
    divider: {
        flex: 1,
        height: 1,
        backgroundColor: '#E0E0E0',
    },
    fieldContainer: {
        marginBottom: 24,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F8F8F8',
    },
    label: {
        fontSize: 15,
        fontWeight: '600',
        color: '#333',
        marginBottom: 4,
    },
    required: {
        color: '#FF4444',
    },
    helperText: {
        fontSize: 12,
        color: '#888',
        marginBottom: 12,
    },
    starContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: 8,
    },
    inputWrapper: {
        borderWidth: 1,
        borderColor: '#E0E0E0',
        borderRadius: 10,
        backgroundColor: '#FAFAFA',
        paddingHorizontal: 12,
    },
    input: {
        height: 48,
        fontSize: 16,
        color: '#333',
    },
    scaleLabels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 8,
        marginTop: 8,
    },
    scaleLabel: {
        fontSize: 11,
        color: '#888',
        fontWeight: '500',
    },
    footer: {
        flexDirection: 'row',
        padding: 16,
        paddingBottom: Platform.OS === 'ios' ? 32 : 16,
        borderTopWidth: 1,
        borderTopColor: '#F0F0F0',
        gap: 12,
        backgroundColor: '#fff',
    },
    submitButton: {
        flex: 2,
        flexDirection: 'row',
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#E06C0E',
        gap: 8,
    },
    submitButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
    selectionContainer: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 8,
    },
    selectionButton: {
        flex: 1,
        paddingVertical: 12,
        paddingHorizontal: 4,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E0E0E0',
        backgroundColor: '#FAFAFA',
        alignItems: 'center',
        justifyContent: 'center',
    },
    selectionButtonActive: {
        borderColor: '#E06C0E',
        backgroundColor: 'rgba(224, 108, 14, 0.1)',
    },
    selectionButtonText: {
        fontSize: 14,
        color: '#666',
        fontWeight: '500',
        textAlign: 'center',
    },
    selectionButtonTextActive: {
        color: '#E06C0E',
        fontWeight: '700',
    },
    errorText: {
        color: '#FF4444',
        fontSize: 12,
        marginTop: 4,
        marginLeft: 4
    }
});
