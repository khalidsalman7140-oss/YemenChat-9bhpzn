/*
 * YemenChat - Home Screen
 * المنصة الرسمية للمطور خالد سلمان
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
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { MaterialIcons, FontAwesome } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors, Spacing, FontSize, Radius, Shadow } from '@/constants/theme';
import { CONTACT, SERVICES, APP_CONFIG } from '@/constants/config';

const QUICK_SERVICES = SERVICES.slice(0, 4);

export default function HomeScreen() {
  const router = useRouter();

  const openWhatsApp = useCallback(() => {
    Linking.openURL(CONTACT.whatsappLink);
  }, []);

  const openTelegram = useCallback(() => {
    Linking.openURL(CONTACT.telegramLink);
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── HERO SECTION ── */}
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.logoWrap}>
              <Image
                source={require('@/assets/images/yemenchat-logo.png')}
                style={styles.logo}
                contentFit="contain"
                transition={200}
              />
            </View>
            <View style={styles.heroText}>
              <Text style={styles.appName}>{APP_CONFIG.name}</Text>
              <Text style={styles.appNameEn}>{APP_CONFIG.nameEn}</Text>
            </View>
          </View>
          <Text style={styles.tagline}>{APP_CONFIG.tagline}</Text>
          <Text style={styles.heroDesc}>
            نقدم خدمات رقمية شاملة لليمنيين في الداخل والخارج — من التحويلات
            المالية إلى البرمجة والمعاملات الرسمية، كل ما تحتاجه في مكان واحد.
          </Text>

          {/* CTA Buttons */}
          <View style={styles.ctaRow}>
            <TouchableOpacity
              style={styles.ctaPrimary}
              onPress={() => router.push('/(tabs)/request')}
              activeOpacity={0.8}
            >
              <MaterialIcons name="add-circle" size={18} color={Colors.white} />
              <Text style={styles.ctaPrimaryText}>اطلب خدمة الآن</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.ctaSecondary}
              onPress={openWhatsApp}
              activeOpacity={0.8}
            >
              <FontAwesome name="whatsapp" size={18} color={Colors.black} />
              <Text style={styles.ctaSecondaryText}>واتساب مباشر</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── DIVIDER ── */}
        <View style={styles.divider} />

        {/* ── DEVELOPER BADGE ── */}
        <View style={styles.devBadge}>
          <Image
            source={require('@/assets/images/khalid-salman.jpg')}
            style={styles.devPhoto}
            contentFit="cover"
            transition={200}
          />
          <View>
            <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 4 }}>
              <MaterialIcons name="verified" size={14} color={Colors.accent} />
              <Text style={styles.devBadgeText}>المطور الرسمي</Text>
            </View>
            <Text style={styles.devName}>{APP_CONFIG.developer}</Text>
          </View>
        </View>

        {/* ── QUICK STATS ── */}
        <View style={styles.statsRow}>
          {STATS.map((s) => (
            <View key={s.label} style={styles.statCard}>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* ── QUICK SERVICES ── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>خدماتنا المميزة</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/services')}>
            <Text style={styles.seeAll}>عرض الكل</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.servicesGrid}>
          {QUICK_SERVICES.map((s) => (
            <TouchableOpacity
              key={s.id}
              style={styles.serviceCard}
              activeOpacity={0.75}
              onPress={() => router.push('/(tabs)/request')}
            >
              <Text style={styles.serviceIcon}>{s.icon}</Text>
              <Text style={styles.serviceTitle}>{s.title}</Text>
              <Text style={styles.serviceDesc} numberOfLines={2}>
                {s.description}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── WHY US ── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>لماذا يمن شات؟</Text>
        </View>

        {WHY_US.map((item) => (
          <View key={item.title} style={styles.whyCard}>
            <View style={styles.whyIconWrap}>
              <MaterialIcons name={item.icon as any} size={22} color={Colors.black} />
            </View>
            <View style={styles.whyText}>
              <Text style={styles.whyTitle}>{item.title}</Text>
              <Text style={styles.whyDesc}>{item.desc}</Text>
            </View>
          </View>
        ))}

        {/* ── CONTACT STRIP ── */}
        <View style={styles.contactStrip}>
          <Text style={styles.contactStripTitle}>تواصل مع المطور مباشرة</Text>
          <View style={styles.contactBtns}>
            <TouchableOpacity
              style={[styles.contactBtn, { backgroundColor: Colors.whatsapp }]}
              onPress={openWhatsApp}
              activeOpacity={0.8}
            >
              <FontAwesome name="whatsapp" size={20} color={Colors.white} />
              <Text style={styles.contactBtnText}>واتساب</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.contactBtn, { backgroundColor: Colors.telegram }]}
              onPress={openTelegram}
              activeOpacity={0.8}
            >
              <FontAwesome name="telegram" size={20} color={Colors.white} />
              <Text style={styles.contactBtnText}>تليجرام</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const STATS = [
  { value: '٨+', label: 'خدمة متكاملة' },
  { value: '٢٤/٧', label: 'دعم مستمر' },
  { value: '١٠٠٪', label: 'أمان وخصوصية' },
];

const WHY_US = [
  {
    icon: 'speed',
    title: 'سرعة فائقة على إنترنت اليمن',
    desc: 'مُحسَّن للعمل بسرعة حتى مع الإنترنت الضعيف',
  },
  {
    icon: 'security',
    title: 'بيانات محمية بالكامل',
    desc: 'بياناتك محفوظة بشكل آمن ومشفر لدى المطور مباشرة',
  },
  {
    icon: 'support-agent',
    title: 'دعم شخصي من المطور',
    desc: 'تتعامل مباشرة مع المطور خالد سلمان لضمان أفضل نتيجة',
  },
  {
    icon: 'payments',
    title: 'بلا تكاليف مخفية',
    desc: 'أسعار شفافة ومناسبة للسوق اليمني',
  },
];

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingBottom: Spacing.xl,
  },

  // Hero
  hero: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
    backgroundColor: Colors.white,
    borderBottomWidth: 2,
    borderBottomColor: Colors.black,
  },
  heroTop: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  logoWrap: {
    width: 64,
    height: 64,
    borderRadius: Radius.md,
    borderWidth: 2,
    borderColor: Colors.black,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
  },
  logo: {
    width: 64,
    height: 64,
  },
  heroText: {
    flex: 1,
    alignItems: 'flex-end',
  },
  appName: {
    fontSize: FontSize.title,
    fontWeight: '800',
    color: Colors.black,
    textAlign: 'right',
    letterSpacing: 0.5,
  },
  appNameEn: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.accent,
    textAlign: 'right',
    letterSpacing: 1,
  },
  tagline: {
    fontSize: FontSize.base,
    fontWeight: '700',
    color: Colors.black,
    textAlign: 'right',
    marginBottom: Spacing.sm,
  },
  heroDesc: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'right',
    lineHeight: 24,
    marginBottom: Spacing.lg,
  },
  ctaRow: {
    flexDirection: 'row-reverse',
    gap: Spacing.sm,
  },
  ctaPrimary: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.black,
    paddingVertical: 14,
    borderRadius: Radius.md,
    gap: 6,
  },
  ctaPrimaryText: {
    color: Colors.white,
    fontWeight: '700',
    fontSize: FontSize.base,
  },
  ctaSecondary: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    paddingVertical: 14,
    borderRadius: Radius.md,
    borderWidth: 2,
    borderColor: Colors.black,
    gap: 6,
  },
  ctaSecondaryText: {
    color: Colors.black,
    fontWeight: '700',
    fontSize: FontSize.base,
  },

  // Divider
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.md,
  },

  // Dev Badge
  devBadge: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  devPhoto: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: Colors.black,
  },
  devBadgeText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  devName: {
    fontSize: FontSize.base,
    color: Colors.black,
    fontWeight: '700',
  },

  // Stats
  statsRow: {
    flexDirection: 'row-reverse',
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.black,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  statValue: {
    fontSize: FontSize.xl,
    fontWeight: '800',
    color: Colors.white,
  },
  statLabel: {
    fontSize: FontSize.xs,
    color: '#AAAAAA',
    marginTop: 2,
    textAlign: 'center',
  },

  // Section Header
  sectionHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.black,
  },
  seeAll: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.accent,
    textDecorationLine: 'underline',
  },

  // Services Grid
  servicesGrid: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  serviceCard: {
    width: '47.5%',
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.black,
    padding: Spacing.md,
    ...Shadow.card,
  },
  serviceIcon: {
    fontSize: 28,
    marginBottom: Spacing.xs,
  },
  serviceTitle: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.black,
    textAlign: 'right',
    marginBottom: 4,
  },
  serviceDesc: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: 'right',
    lineHeight: 16,
  },

  // Why Us
  whyCard: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  whyIconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    borderWidth: 1.5,
    borderColor: Colors.black,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    flexShrink: 0,
  },
  whyText: {
    flex: 1,
  },
  whyTitle: {
    fontSize: FontSize.base,
    fontWeight: '700',
    color: Colors.black,
    textAlign: 'right',
    marginBottom: 2,
  },
  whyDesc: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'right',
    lineHeight: 20,
  },

  // Contact Strip
  contactStrip: {
    marginHorizontal: Spacing.md,
    marginTop: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.black,
    padding: Spacing.md,
  },
  contactStripTitle: {
    fontSize: FontSize.base,
    fontWeight: '700',
    color: Colors.black,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  contactBtns: {
    flexDirection: 'row-reverse',
    gap: Spacing.sm,
  },
  contactBtn: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: Radius.md,
    gap: 6,
  },
  contactBtnText: {
    color: Colors.white,
    fontWeight: '700',
    fontSize: FontSize.base,
  },
});
