import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Dimensions } from 'react-native'
import React from 'react'
import { useNavigation } from '@react-navigation/native'
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'
import Feather from 'react-native-vector-icons/Feather'
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'

const Forms = () => {
  const navigation = useNavigation()
  const { t } = useTranslation()

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t('forms.title')}</Text>
          <Text style={styles.headerSubtitle}>{t('forms.subtitle')}</Text>
        </View>

        <View style={styles.buttonGrid}>
          <FormCard
            title={t('forms.cards.paymentCollections.title')}
            description={t('forms.cards.paymentCollections.description')}
            icon="wallet"
            iconLibrary="MaterialCommunityIcons"
            color="#4CAF50"
            onPress={() => navigation.navigate('PaymentCollections')}
          />

          <FormCard
            title={t('forms.cards.leadsGeneration.title')}
            description={t('forms.cards.leadsGeneration.description')}
            icon="users"
            iconLibrary="FontAwesome5"
            color="#2196F3"
            onPress={() => navigation.navigate('LeadsGeneration')}
          />

          <FormCard
            title={t('forms.cards.marketingCollaterals.title')}
            description={t('forms.cards.marketingCollaterals.description')}
            icon="bullhorn"
            iconLibrary="MaterialCommunityIcons"
            color="#9C27B0"
            onPress={() => navigation.navigate('MarketingCollaterals')}
          />

          <FormCard
            title={t('forms.cards.customerRegistration.title')}
            description={t('forms.cards.customerRegistration.description')}
            icon="account-plus"
            iconLibrary="MaterialCommunityIcons"
            color="#E06C0E"
            onPress={() => navigation.navigate('CustomerRegistration')}
          />

          <FormCard
            title={t('forms.cards.demoProductHandover.title')}
            description={t('forms.cards.demoProductHandover.description')}
            icon="gift"
            iconLibrary="MaterialCommunityIcons"
            color="#FF5722"
            onPress={() => navigation.navigate('DemoProductHandover')}
          />
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('forms.quickActions.title')}</Text>
            <View style={styles.sectionLine} />
          </View>
          <View style={styles.quickActions}>
            <QuickActionButton
              label={t('forms.quickActions.attendance')}
              icon="clipboard-check"
              onPress={() => navigation.navigate('AttendaceScreen')}
            />
            <QuickActionButton
              label={t('forms.quickActions.expense')}
              icon="wallet"
              onPress={() => navigation.navigate('ExpenseClaims')}
            />
            <QuickActionButton
              label={t('forms.quickActions.stock')}
              icon="box-open"
              iconLibrary="FontAwesome5"
              onPress={() => navigation.navigate('StockScreens')}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const FormCard = ({ title, description, icon, iconLibrary, color, onPress }) => {
  const IconComponent = iconLibrary === 'MaterialCommunityIcons'
    ? MaterialCommunityIcons
    : FontAwesome5

  return (
    <TouchableOpacity
      style={[styles.formCard, { borderLeftColor: color }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeaderRow}>
        <View style={[styles.iconContainer, { backgroundColor: `${color}10` }]}>
          <IconComponent name={icon} size={28} color={color} />
        </View>
        <View style={styles.cardTextContent}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.cardDescription}>{description}</Text>
        </View>
        <Feather name="chevron-right" size={20} color="#CCC" />
      </View>
    </TouchableOpacity>
  )
}

const QuickActionButton = ({ label, icon, iconLibrary, onPress }) => {
  const IconComponent = iconLibrary === 'FontAwesome5' ? FontAwesome5 : MaterialCommunityIcons

  return (
    <TouchableOpacity
      style={styles.quickActionButton}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.quickIconBox}>
        <IconComponent name={icon} size={22} color="#E06C0E" />
      </View>
      <Text style={styles.quickActionLabel}>{label}</Text>
    </TouchableOpacity>
  )
}

export default Forms

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  buttonGrid: {
    marginBottom: 20,
  },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 5,
    borderWidth: 1,
    borderTopColor: '#E5E7EB',
    borderRightColor: '#E5E7EB',
    borderBottomColor: '#E5E7EB',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 54,
    height: 54,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardTextContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
  section: {
    marginTop: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    marginRight: 10,
  },
  sectionLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickActionButton: {
    width: '31%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  quickIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF2E8',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickActionLabel: {
    fontSize: 12,
    color: '#333',
    fontWeight: '600',
  },
})