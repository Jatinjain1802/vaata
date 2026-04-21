import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';

import { useTranslation } from 'react-i18next';

const CategoryFilter = ({ categories, selectedCategory, onCategorySelect }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.categoryFilters}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {categories.map((category, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.categoryBtn,
              selectedCategory === category && styles.activeCategoryBtn,
            ]}
            onPress={() => onCategorySelect(category)}>
            <Text
              style={[
                styles.categoryText,
                selectedCategory === category && styles.activeCategoryText,
              ]}>
              {category === 'All' ? t('productScreens.catalog.all') : category}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  categoryFilters: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  categoryBtn: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E06C0E',
    marginRight: 10,
    marginTop: 5,
  },
  categoryText: {
    fontSize: 13,
    color: '#E06C0E',
  },
  activeCategoryBtn: {
    backgroundColor: '#E06C0E',
    borderColor: '#E06C0E',
  },
  activeCategoryText: {
    color: '#fff',
  },
});

export default CategoryFilter;

