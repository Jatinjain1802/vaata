import React from 'react';
import { View, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';

const SearchBar = ({ searchQuery, onSearchChange, layoutMode, onLayoutToggle }) => {
  return (
    <View style={styles.searchRow}>
      <View style={styles.searchContainer}>
        <Ionicons
          name="search"
          size={20}
          color="#777"
          style={{ marginRight: 8 }}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name, SKU, or description..."
          placeholderTextColor="#999"
          value={searchQuery}
          onChangeText={onSearchChange}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => onSearchChange('')}>
            <Ionicons name="close-circle" size={22} color="#777" />
          </TouchableOpacity>
        )}
      </View>
      <TouchableOpacity style={styles.layoutToggle} onPress={onLayoutToggle}>
        <Icon
          name={layoutMode === 'list' ? 'view-grid' : 'view-list'}
          size={24}
          color="#E06C0E"
        />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 10,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    height: '100%',
  },
  layoutToggle: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF2E8',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E06C0E',
  },
});

export default SearchBar;

