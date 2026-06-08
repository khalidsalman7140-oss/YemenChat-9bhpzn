/*
 * YemenChat - Contact Screen
 * Direct Communication with Developer Khalid Salman
 * Powered by OnSpace.AI
 */

import React, { useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons, FontAwesome } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, Radius, Shadow } from '@/constants/theme';
import { CONTACT, APP_CONFIG } from '@/constants/config';

export default function ContactScreen() {
  const openWhatsApp1 = useCallback(() => {
    Linking.openURL(CONTACT.whatsappLink);
  }, []);

  const openWhatsApp2 = useCallback(() => {
    Linking.openURL(`https://wa.me/967${CONTACT.whatsapp2}`);
  }, []);

  const openTelegram = useCallback(() => {
    Linking.openURL(CONTACT.telegramLink);
  }, []);

  const openEmail = useCallback(() => {
    Linking.openURL(`mailto:${CONTACT.email}?subject=استفسار - يمن شات`);
  }, []);

  const callPhone = useCallback((number: string) => {
    Linking.openURL(`tel:${number}`);
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>تواصل معنا</Text>
          <Text style={styles.headerSub}>
            المطور خالد سلمان متاح للرد على استفساراتك
          </Text>
        </View>

        {/* Developer Card */}
        <View style={styles.devCard}>
          <View style={styles.devAvatar}>
            <Text style={styles.devAvatarText}>خ</Text>
          </View>
          <View style={styles.devInfo}>
            <Text style={styles.devName}>{APP_CONFIG.developer}</Text>
            <Text style={styles.devRole}>المطور والمؤسس — {APP_CONFIG.name}</Text>
            <View style={styles.availBadge}>
              <View style={styles.availDot} />
              <Text style={styles.availText}>متاح للرد</Text>
            </View>
          </View>
        </View>

        {/* ── CONTACT METHODS ── */}
        <Text style={styles.sectionTitle}>قنوات التواصل المباشرة</Text>

        {/* WhatsApp 1 */}
        <TouchableOpacity
          style={styles.contactCard}
          onPress={openWhatsApp1}
          activeOpacity={0.75}
        >
          <View style={[styles.contactIconWrap, { backgroundColor: Colors.whatsapp }]}>
            <FontAwesome name="whatsapp" size={26} color={Colors.white} />
          </View>
          <View style={styles.contactInfo}>
            <Text style={styles.contactTitle}>واتساب (رقم ١)</Text>
            <Text style={styles.contactValue}>{CONTACT.whatsapp1}</Text>
            <Text style={styles.contactHint}>للرسائل والمحادثات</Text>
          </View>
          <MaterialIcons name="arrow-back-ios" size={18} color={Colors.black} />
        </TouchableOpacity>

        {/* WhatsApp 2 */}
        <TouchableOpacity
          style={styles.contactCard}
          onPress={openWhatsApp2}
          activeOpacity={0.75}
        >
          <View style={[styles.contactIconWrap, { backgroundColor: Colors.whatsapp }]}>
            <FontAwesome name="whatsapp" size={26} color={Colors.white} />
          </View>
          <View style={styles.contactInfo}>
            <Text style={styles.contactTitle}>واتساب (رقم ٢)</Text>
            <Text style={styles.contactValue}>{CONTACT.whatsapp2}</Text>
            <Text style={styles.contactHint}>رقم احتياطي للتواصل</Text>
          </View>
          <MaterialIcons name="arrow-back-ios" size={18} color={Colors.black} />
        </TouchableOpacity>

        {/* Telegram */}
        <TouchableOpacity
          style={styles.contactCard}
          onPress={openTelegram}
          activeOpacity={0.75}
        >
          <View style={[styles.contactIconWrap, { backgroundColor: Colors.telegram }]}>
            <FontAwesome name="telegram" size={26} color={Colors.white} />
          </View>
          <View style={styles.contactInfo}>
            <Text style={styles.contactTitle}>تليجرام</Text>
            <Text style={styles.contactValue}>@{CONTACT.telegram}</Text>
            <Text style={styles.contactHint}>للمشاريع والتفاصيل التقنية</Text>
          </View>
          <MaterialIcons name="arrow-back-ios" size={18} color={Colors.black} />
        </TouchableOpacity>

        {/* Email */}
        <TouchableOpacity
          style={styles.contactCard}
          onPress={openEmail}
          activeOpacity={0.75}
        >
          <View style={[styles.contactIconWrap, { backgroundColor: '#D44638' }]}>
            <MaterialIcons name="email" size={26} color={Colors.white} />
          </View>
          <View style={styles.contactInfo}>
            <Text style={styles.contactTitle}>البريد الإلكتروني</Text>
            <Text style={styles.contactValue}>{CONTACT.email}</Text>
            <Text style={styles.contactHint}>للمراسلات الرسمية</Text>
          </View>
          <MaterialIcons name="arrow-back-ios" size={18} color={Colors.black} />
        </TouchableOpacity>

        {/* ── CALL SECTION ── */}
        <Text style={styles.sectionTitle}>الاتصال الهاتفي المباشر</Text>

        <View style={styles.callRow}>
          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => callPhone(CONTACT.whatsapp1)}
            activeOpacity={0.8}
          >
            <MaterialIcons name="call" size={22} color={Colors.white} />
            <Text style={styles.callBtnText}>{CONTACT.whatsapp1}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.callBtn, styles.callBtnAlt]}
            onPress={() => callPhone(CONTACT.whatsapp2)}
            activeOpacity={0.8}
          >
            <MaterialIcons name="call" size={22} color={Colors.black} />
            <Text style={[styles.callBtnText, { color: Colors.black }]}>
              {CONTACT.whatsapp2}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── ABOUT SECTION ── */}
        <View style={styles.aboutBox}>
          <Text style={styles.aboutTitle}>عن منصة يمن شات</Text>
          <Text style={styles.aboutText}>
            منصة يمن شات (YemenChat) هي مبادرة رقمية يمنية خالصة، أسسها المطور
            خالد سلمان بهدف سد الفجوة الرقمية وتوفير خدمات تقنية وعملية
            للمواطن اليمني داخل اليمن وخارجه — بسرعة، أمان، وبأسعار مناسبة.
          </Text>
          <View style={styles.aboutDivider} />
          <View style={styles.techBadgeRow}>
            <View style={styles.techBadge}>
              <Text style={styles.techBadgeText}>Powered by OnSpace.AI</Text>
            </View>
            <View style={styles.techBadge}>
              <Text style={styles.techBadgeText}>Replit Ready</Text>
            </View>
          </View>
        </View>

        {/* Webhook Status Info */}
        <View style={styles.webhookInfo}>
          <MaterialIcons name="cable" size={14} color={Colors.textMuted} />
          <Text style={styles.webhookText}>
            API Bridge: جاهز للربط مع قاعدة بيانات يمن شات في Replit
          </Text>
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingBottom: Spacing.xl,
  },

  // Header
  header: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 2,
    borderBottomColor: Colors.black,
    backgroundColor: Colors.white,
  },
  headerTitle: {
    fontSize: FontSize.title,
    fontWeight: '800',
    color: Colors.black,
    textAlign: 'right',
  },
  headerSub: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'right',
    marginTop: 2,
  },

  // Developer Card
  devCard: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    margin: Spacing.md,
    backgroundColor: Colors.black,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  devAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: Colors.white,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  devAvatarText: {
    fontSize: FontSize.xl,
    fontWeight: '800',
    color: Colors.white,
  },
  devInfo: {
    flex: 1,
  },
  devName: {
    fontSize: FontSize.lg,
    fontWeight: '800',
    color: Colors.white,
    textAlign: 'right',
  },
  devRole: {
    fontSize: FontSize.sm,
    color: '#AAAAAA',
    textAlign: 'right',
    marginBottom: 6,
  },
  availBadge: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-end',
  },
  availDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.accent,
  },
  availText: {
    fontSize: FontSize.xs,
    color: Colors.accent,
    fontWeight: '600',
  },

  // Section Title
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.black,
    textAlign: 'right',
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    marginBottom: Spacing.sm,
  },

  // Contact Card
  contactCard: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.md,
    backgroundColor: Colors.white,
  },
  contactIconWrap: {
    width: 52,
    height: 52,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  contactInfo: {
    flex: 1,
  },
  contactTitle: {
    fontSize: FontSize.base,
    fontWeight: '700',
    color: Colors.black,
    textAlign: 'right',
  },
  contactValue: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'right',
    marginTop: 2,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  } as any,
  contactHint: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: 'right',
    marginTop: 1,
  },

  // Call Buttons
  callRow: {
    flexDirection: 'column',
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  callBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.black,
    borderRadius: Radius.md,
    paddingVertical: 14,
    gap: 8,
  },
  callBtnAlt: {
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: Colors.black,
  },
  callBtnText: {
    fontSize: FontSize.base,
    fontWeight: '700',
    color: Colors.white,
  },

  // About
  aboutBox: {
    marginHorizontal: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.black,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  aboutTitle: {
    fontSize: FontSize.base,
    fontWeight: '700',
    color: Colors.black,
    textAlign: 'right',
    marginBottom: Spacing.sm,
  },
  aboutText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'right',
    lineHeight: 22,
  },
  aboutDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.sm,
  },
  techBadgeRow: {
    flexDirection: 'row-reverse',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  techBadge: {
    backgroundColor: Colors.black,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  techBadgeText: {
    fontSize: FontSize.xs,
    color: Colors.white,
    fontWeight: '600',
  },

  // Webhook Info
  webhookInfo: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
  },
  webhookText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});

const Platform = require('react-native').Platform;
