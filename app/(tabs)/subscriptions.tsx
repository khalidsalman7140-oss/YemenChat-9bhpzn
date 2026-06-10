/*
 * YemenChat - Subscription Plans Screen
 * Free | Pro | Enterprise
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth, useAlert, getSupabaseClient } from '@/template';
import { Colors, Spacing, FontSize, Radius, Shadow } from '@/constants/theme';
import { CONTACT } from '@/constants/config';

interface Plan {
  id: 'free' | 'pro' | 'enterprise';
  nameAr: string;
  price: string;
  priceUnit: string;
  tagline: string;
  color: string;
  popular?: boolean;
  features: { text: string; included: boolean }[];
  ctaLabel: string;
  ctaAction: 'signup' | 'whatsapp' | 'current';
}

const PLANS: Plan[] = [
  {
    id: 'free',
    nameAr: 'المجاني',
    price: '0',
    priceUnit: '$ / شهر',
    tagline: 'للبدء والتجربة',
    color: '#6B7280',
    features: [
      { text: 'طلب خدمة واحدة شهرياً', included: true },
      { text: 'المساعد الذكي (5 رسائل/يوم)', included: true },
      { text: 'دعم عبر الإيميل', included: true },
      { text: 'بناء تطبيق واحد بالذكاء الاصطناعي', included: true },
      { text: 'أولوية في معالجة الطلبات', included: false },
      { text: 'دعم واتساب مباشر', included: false },
      { text: 'تطبيقات غير محدودة', included: false },
      { text: 'لوحة تحكم متقدمة', included: false },
      { text: 'تكامل API مخصص', included: false },
      { text: 'مدير حساب مخصص', included: false },
    ],
    ctaLabel: 'الخطة الحالية',
    ctaAction: 'current',
  },
  {
    id: 'pro',
    nameAr: 'الاحترافي',
    price: '29',
    priceUnit: '$ / شهر',
    tagline: 'للأفراد والشركات الصغيرة',
    color: '#3B82F6',
    popular: true,
    features: [
      { text: 'طلبات خدمة غير محدودة', included: true },
      { text: 'المساعد الذكي غير محدود', included: true },
      { text: 'دعم واتساب مباشر', included: true },
      { text: 'بناء تطبيقات غير محدود بالذكاء الاصطناعي', included: true },
      { text: 'أولوية في معالجة الطلبات', included: true },
      { text: 'تخزين سحابي 10GB', included: true },
      { text: 'تقارير وإحصائيات شهرية', included: true },
      { text: 'لوحة تحكم متقدمة', included: false },
      { text: 'تكامل API مخصص', included: false },
      { text: 'مدير حساب مخصص', included: false },
    ],
    ctaLabel: 'اشترك الآن',
    ctaAction: 'whatsapp',
  },
  {
    id: 'enterprise',
    nameAr: 'المؤسسي',
    price: '99',
    priceUnit: '$ / شهر',
    tagline: 'للشركات والمؤسسات الكبرى',
    color: '#000000',
    features: [
      { text: 'كل مميزات الباقة الاحترافية', included: true },
      { text: 'مدير حساب مخصص', included: true },
      { text: 'لوحة تحكم متقدمة مخصصة', included: true },
      { text: 'تكامل API مخصص', included: true },
      { text: 'تخزين سحابي 100GB', included: true },
      { text: 'دعم فني 24/7 على مدار الساعة', included: true },
      { text: 'SLA بضمان 99.9% uptime', included: true },
      { text: 'تدريب الفريق على المنصة', included: true },
      { text: 'تقارير مخصصة ولا محدودة', included: true },
      { text: 'تطوير ميزات حصرية للمؤسسة', included: true },
    ],
    ctaLabel: 'تواصل للاشتراك',
    ctaAction: 'whatsapp',
  },
];

// Feature comparison rows
const COMPARISON_FEATURES = [
  { label: 'الطلبات الشهرية', free: '١', pro: 'غير محدود', enterprise: 'غير محدود' },
  { label: 'رسائل المساعد الذكي', free: '٥/يوم', pro: 'غير محدود', enterprise: 'غير محدود' },
  { label: 'بناء التطبيقات بالذكاء الاصطناعي', free: '١', pro: 'غير محدود', enterprise: 'غير محدود' },
  { label: 'التخزين السحابي', free: '—', pro: '10 GB', enterprise: '100 GB' },
  { label: 'الدعم الفني', free: 'إيميل', pro: 'واتساب', enterprise: '24/7' },
  { label: 'أولوية المعالجة', free: '—', pro: '✓', enterprise: '✓ (فورية)' },
  { label: 'API مخصص', free: '—', pro: '—', enterprise: '✓' },
  { label: 'مدير حساب', free: '—', pro: '—', enterprise: '✓' },
];

export default function SubscriptionsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { showAlert } = useAlert();
  const [activeTab, setActiveTab] = useState<'plans' | 'compare'>('plans');
  const [currentPlan] = useState<'free' | 'pro' | 'enterprise'>('free');
  const [processing, setProcessing] = useState<string | null>(null);

  const handleSubscribe = async (plan: Plan) => {
    if (plan.ctaAction === 'current') return;

    if (!user) {
      showAlert('تسجيل الدخول مطلوب', 'يرجى تسجيل الدخول أولاً للاشتراك', [
        { text: 'إلغاء', style: 'cancel' },
        { text: 'تسجيل الدخول', onPress: () => router.push('/login') },
      ]);
      return;
    }

    if (plan.ctaAction === 'whatsapp') {
      const msg = `مرحباً المطور خالد سلمان،\nأرغب في الاشتراك في خطة ${plan.nameAr} (${plan.price}${plan.priceUnit})\nالبريد الإلكتروني: ${user.email}`;
      Linking.openURL(`https://wa.me/967783701365?text=${encodeURIComponent(msg)}`);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>خطط الاشتراك</Text>
        <Text style={styles.headerSub}>اختر الخطة المناسبة لاحتياجاتك</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'plans' && styles.tabActive]}
          onPress={() => setActiveTab('plans')}
        >
          <Text style={[styles.tabText, activeTab === 'plans' && styles.tabTextActive]}>
            الخطط
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'compare' && styles.tabActive]}
          onPress={() => setActiveTab('compare')}
        >
          <Text style={[styles.tabText, activeTab === 'compare' && styles.tabTextActive]}>
            مقارنة المميزات
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {activeTab === 'plans' ? (
          <>
            {/* Plans */}
            {PLANS.map((plan) => (
              <View key={plan.id} style={[
                styles.planCard,
                { borderColor: plan.color },
                plan.popular ? styles.planCardPopular : null,
                currentPlan === plan.id ? styles.planCardCurrent : null,
              ]}>
                {plan.popular ? (
                  <View style={[styles.popularBadge, { backgroundColor: plan.color }]}>
                    <MaterialIcons name="star" size={12} color={Colors.white} />
                    <Text style={styles.popularBadgeText}>الأكثر شعبية</Text>
                  </View>
                ) : null}
                {currentPlan === plan.id ? (
                  <View style={styles.currentBadge}>
                    <Text style={styles.currentBadgeText}>خطتك الحالية</Text>
                  </View>
                ) : null}

                {/* Plan Header */}
                <View style={styles.planHeader}>
                  <View>
                    <Text style={[styles.planPrice, { color: plan.color }]}>{plan.price}$</Text>
                    <Text style={styles.planUnit}>{plan.priceUnit}</Text>
                  </View>
                  <View style={styles.planTitleWrap}>
                    <Text style={[styles.planName, { color: plan.color }]}>{plan.nameAr}</Text>
                    <Text style={styles.planTagline}>{plan.tagline}</Text>
                  </View>
                </View>

                {/* Features */}
                <View style={styles.featuresWrap}>
                  {plan.features.map((f, i) => (
                    <View key={i} style={styles.featureRow}>
                      <MaterialIcons
                        name={f.included ? 'check-circle' : 'cancel'}
                        size={18}
                        color={f.included ? plan.color : '#D1D5DB'}
                      />
                      <Text style={[styles.featureText, !f.included && styles.featureTextDisabled]}>
                        {f.text}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* CTA */}
                <TouchableOpacity
                  style={[
                    styles.ctaBtn,
                    { backgroundColor: plan.ctaAction === 'current' ? Colors.surface : plan.color },
                    { borderColor: plan.color },
                  ]}
                  onPress={() => handleSubscribe(plan)}
                  disabled={plan.ctaAction === 'current' || processing === plan.id}
                  activeOpacity={0.8}
                >
                  {processing === plan.id ? (
                    <ActivityIndicator color={Colors.white} />
                  ) : (
                    <>
                      <MaterialIcons
                        name={plan.ctaAction === 'current' ? 'check' : plan.ctaAction === 'whatsapp' ? 'phone' : 'arrow-forward'}
                        size={18}
                        color={plan.ctaAction === 'current' ? plan.color : Colors.white}
                      />
                      <Text style={[
                        styles.ctaBtnText,
                        plan.ctaAction === 'current' && { color: plan.color },
                      ]}>
                        {plan.ctaLabel}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            ))}

            {/* Note */}
            <View style={styles.noteBox}>
              <MaterialIcons name="info-outline" size={18} color={Colors.textMuted} />
              <Text style={styles.noteText}>
                الأسعار بالدولار الأمريكي. للدفع باليمني ريال أو طرق أخرى، تواصل مع المطور مباشرة عبر واتساب.
              </Text>
            </View>
          </>
        ) : (
          /* Comparison Table */
          <View style={styles.compareWrap}>
            {/* Table Header */}
            <View style={styles.compareHeader}>
              <View style={styles.compareFeatureCol}>
                <Text style={styles.compareHeaderText}>الميزة</Text>
              </View>
              {PLANS.map((p) => (
                <View key={p.id} style={[styles.comparePlanCol, { borderColor: p.color }]}>
                  <Text style={[styles.comparePlanName, { color: p.color }]}>{p.nameAr}</Text>
                  <Text style={[styles.comparePlanPrice, { color: p.color }]}>{p.price}$</Text>
                </View>
              ))}
            </View>

            {/* Table Rows */}
            {COMPARISON_FEATURES.map((row, i) => (
              <View key={i} style={[styles.compareRow, i % 2 === 0 && styles.compareRowAlt]}>
                <View style={styles.compareFeatureCol}>
                  <Text style={styles.compareFeatureLabel}>{row.label}</Text>
                </View>
                <View style={styles.comparePlanCol}>
                  <Text style={styles.compareValue}>{row.free}</Text>
                </View>
                <View style={styles.comparePlanCol}>
                  <Text style={[styles.compareValue, { color: '#3B82F6', fontWeight: '700' }]}>{row.pro}</Text>
                </View>
                <View style={styles.comparePlanCol}>
                  <Text style={[styles.compareValue, { fontWeight: '700' }]}>{row.enterprise}</Text>
                </View>
              </View>
            ))}

            {/* Upgrade Button */}
            <TouchableOpacity
              style={styles.upgradeBtn}
              onPress={() => {
                const msg = 'مرحباً، أريد الترقية إلى الخطة الاحترافية في يمن شات';
                Linking.openURL(`https://wa.me/967783701365?text=${encodeURIComponent(msg)}`);
              }}
              activeOpacity={0.8}
            >
              <MaterialIcons name="upgrade" size={22} color={Colors.white} />
              <Text style={styles.upgradeBtnText}>ترقية الخطة الآن</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.md,
    backgroundColor: Colors.white, borderBottomWidth: 2, borderBottomColor: Colors.black,
  },
  headerTitle: { fontSize: FontSize.title, fontWeight: '800', color: Colors.black, textAlign: 'right' },
  headerSub: { fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'right', marginTop: 2 },
  tabs: {
    flexDirection: 'row-reverse', backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabActive: { borderBottomWidth: 3, borderBottomColor: Colors.black },
  tabText: { fontSize: FontSize.base, fontWeight: '600', color: Colors.textMuted },
  tabTextActive: { color: Colors.black, fontWeight: '800' },
  content: { padding: Spacing.md },
  planCard: {
    backgroundColor: Colors.white, borderRadius: Radius.lg,
    borderWidth: 2, padding: Spacing.md, marginBottom: Spacing.md,
    position: 'relative', overflow: 'hidden', ...Shadow.card,
  },
  planCardPopular: { ...Shadow.strong },
  planCardCurrent: { backgroundColor: '#F9FAFB' },
  popularBadge: {
    position: 'absolute', top: 0, left: 0,
    flexDirection: 'row-reverse', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 5,
    borderBottomRightRadius: Radius.md,
  },
  popularBadgeText: { fontSize: FontSize.xs, color: Colors.white, fontWeight: '700' },
  currentBadge: {
    position: 'absolute', top: 12, left: 12,
    backgroundColor: '#F0FDF4', borderRadius: Radius.full,
    paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: '#86EFAC',
  },
  currentBadgeText: { fontSize: FontSize.xs, color: '#16A34A', fontWeight: '700' },
  planHeader: {
    flexDirection: 'row-reverse', alignItems: 'flex-start',
    justifyContent: 'space-between', marginBottom: Spacing.md,
    marginTop: Spacing.sm,
  },
  planTitleWrap: { alignItems: 'flex-end' },
  planName: { fontSize: FontSize.xl, fontWeight: '800' },
  planTagline: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 2 },
  planPrice: { fontSize: 32, fontWeight: '900', textAlign: 'left' },
  planUnit: { fontSize: FontSize.xs, color: Colors.textMuted, textAlign: 'left' },
  featuresWrap: { marginBottom: Spacing.md },
  featureRow: {
    flexDirection: 'row-reverse', alignItems: 'center',
    gap: 8, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: Colors.surface,
  },
  featureText: { fontSize: FontSize.sm, color: Colors.black, flex: 1, textAlign: 'right', lineHeight: 20 },
  featureTextDisabled: { color: '#9CA3AF' },
  ctaBtn: {
    flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 14, borderRadius: Radius.md, borderWidth: 2,
  },
  ctaBtnText: { color: Colors.white, fontSize: FontSize.base, fontWeight: '800' },
  noteBox: {
    flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 8,
    backgroundColor: Colors.surface, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.border, padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  noteText: { flex: 1, fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'right', lineHeight: 20 },
  // Comparison Table
  compareWrap: {},
  compareHeader: {
    flexDirection: 'row-reverse', backgroundColor: Colors.black,
    borderRadius: Radius.md, padding: Spacing.sm, marginBottom: 2,
  },
  compareFeatureCol: { flex: 2, paddingHorizontal: 4 },
  comparePlanCol: {
    flex: 1, alignItems: 'center', paddingHorizontal: 2,
    borderWidth: 0, borderRadius: 4,
  },
  compareHeaderText: { fontSize: FontSize.sm, color: Colors.white, fontWeight: '700', textAlign: 'right' },
  comparePlanName: { fontSize: FontSize.sm, fontWeight: '800', textAlign: 'center' },
  comparePlanPrice: { fontSize: FontSize.xs, fontWeight: '600', textAlign: 'center', marginTop: 2 },
  compareRow: {
    flexDirection: 'row-reverse', paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: Colors.border, alignItems: 'center',
  },
  compareRowAlt: { backgroundColor: Colors.surface },
  compareFeatureLabel: { fontSize: FontSize.sm, color: Colors.black, fontWeight: '600', textAlign: 'right' },
  compareValue: { fontSize: FontSize.sm, color: Colors.textSecondary, textAlign: 'center' },
  upgradeBtn: {
    flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center',
    gap: 8, backgroundColor: Colors.black, borderRadius: Radius.md,
    paddingVertical: 16, marginTop: Spacing.lg, ...Shadow.strong,
  },
  upgradeBtnText: { color: Colors.white, fontSize: FontSize.lg, fontWeight: '800' },
});
