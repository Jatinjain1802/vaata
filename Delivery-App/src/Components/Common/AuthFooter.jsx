import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

const AuthFooter = () => {
    const { t } = useTranslation();
    return (
        <View style={styles.footerContainer}>
            <Text style={styles.footerText}> © {new Date().getFullYear()} {t('common.copyright')}</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    footerContainer: {
        paddingVertical: 15,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        marginBottom: 5,
    },
    footerText: {
        color: '#A0A0A0',
        fontSize: 12,
        fontWeight: '500',
    }
});

export default AuthFooter;
