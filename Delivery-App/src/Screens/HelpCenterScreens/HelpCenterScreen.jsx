import React, {useState, useRef, useEffect, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useTranslation} from 'react-i18next';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';

export default function HelpCenterScreen() {
  const {t} = useTranslation();
  const [toggleTab, setToggleTab] = useState('FAQ');
  const [activeStatus, setActiveStatus] = useState('general');
  const [expandedIndex, setExpandedIndex] = useState(null);

  // Get translated statuses
  const statuses = useMemo(
    () => [
      {key: 'general', label: t('helpCenter.categories.general')},
      {key: 'account', label: t('helpCenter.categories.account')},
      {key: 'orders', label: t('helpCenter.categories.orders')},
      {key: 'stock', label: t('helpCenter.categories.stock')},
    ],
    [t],
  );

  // Get translated FAQ data
  const getFaqData = () => {
    const category = activeStatus;
    return t(`helpCenter.faqData.${category}`, {returnObjects: true}) || [];
  };

  // Get translated contact options
  const getContactOptions = () => {
    return [
      {
        id: 1,
        icon: <MaterialIcons name="headset-mic" size={20} color="#d35400" />,
        label: t('helpCenter.contactOptions.supportTeam'),
      },
      {
        id: 2,
        icon: <FontAwesome5 name="whatsapp" size={20} color="#d35400" />,
        label: t('helpCenter.contactOptions.whatsappSupport'),
      },
      {
        id: 3,
        icon: <MaterialIcons name="email" size={20} color="#d35400" />,
        label: t('helpCenter.contactOptions.emailSupport'),
      },
      {
        id: 4,
        icon: <MaterialIcons name="phone" size={20} color="#d35400" />,
        label: t('helpCenter.contactOptions.callSupport'),
      },
      {
        id: 5,
        icon: <MaterialIcons name="report-problem" size={20} color="#d35400" />,
        label: t('helpCenter.contactOptions.reportAnIssue'),
      },
    ];
  };

  // Animated indicator
  const indicatorAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(indicatorAnim, {
      toValue: toggleTab === 'FAQ' ? 0 : 1,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [toggleTab]);

  // Memoize FAQ data and contact options
  const faqData = useMemo(() => getFaqData(), [activeStatus, t]);
  const contactOptions = useMemo(() => getContactOptions(), [t]);

  // Interpolate underline
  const translateX = indicatorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <ScrollView style={styles.container}>
      {/* Toggle Tabs */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          onPress={() => setToggleTab('FAQ')}
          style={styles.toggleTab}>
          <Text
            style={[
              styles.toggleText,
              toggleTab === 'FAQ' && styles.activeToggleText,
            ]}>
            {t('helpCenter.faq')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setToggleTab('Contact us')}
          style={styles.toggleTab}>
          <Text
            style={[
              styles.toggleText,
              toggleTab === 'Contact us' && styles.activeToggleText,
            ]}>
            {t('helpCenter.contactUs')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Animated Orange Line */}
      <View style={styles.indicatorContainer}>
        <Animated.View
          style={[
            styles.indicator,
            {transform: [{translateX: translateX}]},
          ]}
        />
      </View>

      {/* FAQ Content */}
      {toggleTab === 'FAQ' && (
        <>
          {/* Status Filters */}
          <View style={styles.statusFilters}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {statuses.map((status, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.statusBtn,
                    activeStatus === status.key && styles.activeStatusBtn,
                  ]}
                  onPress={() => {
                    setActiveStatus(status.key);
                    setExpandedIndex(null);
                  }}>
                  <Text
                    style={[
                      styles.statusText,
                      activeStatus === status.key && styles.activeStatusText,
                    ]}>
                    {status.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* FAQ Accordion */}
          {Array.isArray(faqData) && faqData.length > 0 ? (
            faqData.map((item, index) => (
              <View key={index} style={styles.faqItem}>
                <TouchableOpacity
                  style={styles.faqHeader}
                  onPress={() =>
                    setExpandedIndex(expandedIndex === index ? null : index)
                  }>
                  <Text style={styles.faqQuestion}>{item.question}</Text>
                  <Ionicons
                    name={expandedIndex === index ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color="#E06C0E"
                  />
                </TouchableOpacity>
                {expandedIndex === index && (
                  <Text style={styles.faqAnswer}>{item.answer}</Text>
                )}
              </View>
            ))
          ) : (
            <View style={styles.faqItem}>
              <Text style={styles.faqQuestion}>
                {t('helpCenter.faqData.general.0.question')}
              </Text>
            </View>
          )}
        </>
      )}

      {/* Contact Us Content */}
      {toggleTab === 'Contact us' && (
        <View style={{marginTop: 10}}>
          {contactOptions.map(item => (
            <TouchableOpacity key={item.id} style={styles.contactCard}>
              <View style={styles.contactRow}>
                {item.icon}
                <Text style={styles.contactText}>{item.label}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#fff',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    position: 'relative',
  },
  toggleTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  toggleText: {
    fontSize: 14,
    color: '#aaa',
    fontWeight: '600',
  },
  activeToggleText: {
    color: 'black',
  },
  indicatorContainer: {
    flexDirection: 'row',
    width: '100%',
    height: 2,
    marginBottom: 20,
  },
  indicator: {
    width: '50%',
    height: 2,
    backgroundColor: '#E06C0E',
  },
  statusFilters: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  statusBtn: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E06C0E',
    marginRight: 10,
    marginTop: 5,
  },
  statusText: {
    fontSize: 13,
    color: '#E06C0E',
  },
  activeStatusBtn: {
    backgroundColor: '#E06C0E',
    borderColor: '#E06C0E',
  },
  activeStatusText: {
    color: '#fff',
  },
  faqItem: {
    marginBottom: 10,
    marginTop: 10,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.12)',
  },
  faqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  faqQuestion: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  faqAnswer: {
    borderTopWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.12)',
    paddingTop: 8,
    marginTop: 8,
    fontSize: 13,
    color: '#555',
  },
  contactCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 22,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: {width: 0, height: 1},
    shadowRadius: 3,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.12)',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactText: {
    marginLeft: 10,
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
});
