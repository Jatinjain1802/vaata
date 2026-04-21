import React from "react";
import { ScrollView, View, Text, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";

const PrivacyPolicy = () => {
  const { t } = useTranslation();
  
  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Introduction */}
      {/* <Text style={styles.heading}>Privacy Policy</Text> */}
      <Text style={styles.paragraph}>
        {t("privacyPolicy.introduction")}
      </Text>

      {/* 1. Types of Data We Collect */}
      <Text style={styles.heading}>{t("privacyPolicy.section1.title")}</Text>
      
      <Text style={styles.subHeading}>{t("privacyPolicy.section1.subSection1.title")}</Text>
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section1.subSection1.description")}
      </Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection1.bullet1")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection1.bullet2")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection1.bullet3")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection1.bullet4")}</Text>

      <Text style={styles.subHeading}>{t("privacyPolicy.section1.subSection2.title")}</Text>
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section1.subSection2.description")}
      </Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection2.bullet1")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection2.bullet2")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection2.bullet3")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection2.bullet4")}</Text>

      <Text style={styles.subHeading}>{t("privacyPolicy.section1.subSection3.title")}</Text>
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section1.subSection3.description")}
      </Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection3.bullet1")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection3.bullet2")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection3.bullet3")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection3.bullet4")}</Text>

      <Text style={styles.subHeading}>{t("privacyPolicy.section1.subSection4.title")}</Text>
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section1.subSection4.description")}
      </Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection4.bullet1")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection4.bullet2")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection4.bullet3")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection4.bullet4")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection4.bullet5")}</Text>

      <Text style={styles.subHeading}>{t("privacyPolicy.section1.subSection5.title")}</Text>
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section1.subSection5.description")}
      </Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection5.bullet1")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection5.bullet2")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection5.bullet3")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection5.bullet4")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection5.bullet5")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection5.bullet6")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection5.bullet7")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection5.bullet8")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection5.bullet9")}</Text>

      <Text style={styles.subHeading}>{t("privacyPolicy.section1.subSection6.title")}</Text>
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section1.subSection6.description")}
      </Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection6.bullet1")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection6.bullet2")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection6.bullet3")}</Text>

      <Text style={styles.subHeading}>{t("privacyPolicy.section1.subSection7.title")}</Text>
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section1.subSection7.description")}
      </Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection7.bullet1")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection7.bullet2")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section1.subSection7.bullet3")}</Text>

      {/* 2. Use of Your Personal Data */}
      <Text style={styles.heading}>{t("privacyPolicy.section2.title")}</Text>
      
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section2.description")}
      </Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section2.bullet1")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section2.bullet2")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section2.bullet3")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section2.bullet4")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section2.bullet5")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section2.bullet6")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section2.bullet7")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section2.bullet8")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section2.bullet9")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section2.bullet10")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section2.bullet11")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section2.bullet12")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section2.bullet13")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section2.bullet14")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section2.bullet15")}</Text>

      {/* 3. Data Storage and Security */}
      <Text style={styles.heading}>{t("privacyPolicy.section3.title")}</Text>
      
      <Text style={styles.subHeading}>{t("privacyPolicy.section3.subSection1.title")}</Text>
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section3.subSection1.description")}
      </Text>

      <Text style={styles.subHeading}>{t("privacyPolicy.section3.subSection2.title")}</Text>
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section3.subSection2.description")}
      </Text>

      <Text style={styles.subHeading}>{t("privacyPolicy.section3.subSection3.title")}</Text>
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section3.subSection3.description")}
      </Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section3.subSection3.bullet1")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section3.subSection3.bullet2")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section3.subSection3.bullet3")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section3.subSection3.bullet4")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section3.subSection3.bullet5")}</Text>

      {/* 4. Disclosure of Your Personal Data */}
      <Text style={styles.heading}>{t("privacyPolicy.section4.title")}</Text>
      
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section4.description")}
      </Text>

      <Text style={styles.subHeading}>{t("privacyPolicy.section4.subSection1.title")}</Text>
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section4.subSection1.description")}
      </Text>

      <Text style={styles.subHeading}>{t("privacyPolicy.section4.subSection2.title")}</Text>
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section4.subSection2.description")}
      </Text>

      <Text style={styles.subHeading}>{t("privacyPolicy.section4.subSection3.title")}</Text>
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section4.subSection3.description")}
      </Text>

      <Text style={styles.subHeading}>{t("privacyPolicy.section4.subSection4.title")}</Text>
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section4.subSection4.description")}
      </Text>

      {/* 5. Your Rights and Choices */}
      <Text style={styles.heading}>{t("privacyPolicy.section5.title")}</Text>
      
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section5.description")}
      </Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section5.bullet1")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section5.bullet2")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section5.bullet3")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section5.bullet4")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section5.bullet5")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section5.bullet6")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section5.bullet7")}</Text>

      {/* 6. Data Retention */}
      <Text style={styles.heading}>{t("privacyPolicy.section6.title")}</Text>
      
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section6.description")}
      </Text>

      {/* 7. Children's Privacy */}
      <Text style={styles.heading}>{t("privacyPolicy.section7.title")}</Text>
      
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section7.description")}
      </Text>

      {/* 8. Changes to This Privacy Policy */}
      <Text style={styles.heading}>{t("privacyPolicy.section8.title")}</Text>
      
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section8.description")}
      </Text>

      {/* 9. Contact Us */}
      <Text style={styles.heading}>{t("privacyPolicy.section9.title")}</Text>
      
      <Text style={styles.paragraph}>
        {t("privacyPolicy.section9.description")}
      </Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section9.bullet1")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section9.bullet2")}</Text>
      <Text style={styles.bulletPoint}>• {t("privacyPolicy.section9.bullet3")}</Text>

      <Text style={styles.paragraph}>
        <Text style={styles.bold}>{t("privacyPolicy.lastUpdated")}</Text> {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
      </Text>

      <View style={styles.footer} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 12,
    backgroundColor: "#fff",
  },
  heading: {
    fontSize: 18,
    fontWeight: "700",
    marginTop: 16,
    marginBottom: 8,
    color: "#000",
  },
  subHeading: {
    fontSize: 15,
    fontWeight: "600",
    marginTop: 12,
    marginBottom: 6,
    color: "#333",
  },
  paragraph: {
    fontSize: 14,
    color: "#333",
    lineHeight: 22,
    marginBottom: 8,
  },
  bulletPoint: {
    fontSize: 14,
    color: "#333",
    lineHeight: 22,
    marginLeft: 8,
    marginBottom: 4,
  },
  bold: {
    fontWeight: "600",
    color: "#000",
  },
  footer: {
    height: 30,
  },
});

export default PrivacyPolicy;
