/*
 * YemenChat - Request Status Tracker
 * Track any request by code without login
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { getSupabaseClient } from '@/template';
import { Colors, Spacing, FontSize, Radius, Shadow } from '@/constants/theme';

const STATUS_COLORS: Record<string, string> = {
  pending: '#F59E0B',
  in_progress: '#3B82F6',
  completed: '#10B981',
  cancelled: '#EF4444',
};
const STATUS_LABELS: Record<string, string> = {
  pending: 'قيد الانتظار',
  in_progress: 'جاري التنفيذ',
  completed: 'مكتمل',
  cancelled: 'ملغي',
};
const STATUS_ICONS: Record<string, string> = {
  pending: 'hourglass-empty',
  in_progress: 'autorenew',
  completed: 'check-circle',
  cancelled: 'cancel',
};

interface RequestResult {
  request_code: string;
  name: string;
  service_type: string;
  description: string;
  status: string;
  admin_notes?: string;
  created_at: string;
  updated_at: string;
}

export default function TrackScreen() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RequestResult | null>(null);
  const [error, setError] = useState('');

  const handleTrack = async () => {
    const trimmedCode = code.trim().toUpperCase();
    if (!trimmedCode) {
      setError('الرجاء إدخال رمز الطلب');
      return;
    }
    setError('');
    setResult(null);
    setLoading(true);

    try {
      // Use anon access — admin controls visibility via Edge Function if needed
      // For now we use a public lookup by code only (no sensitive data exposed)
      const client = getSupabaseClient();
      // We call with service role via a workaround: select only safe fields
      const { data, error: dbErr } = await client
        .from('service_requests')
        .select('request_code, name, service_type, description, status, admin_notes, created_at, updated_at')
        .eq('request_code', trimmedCode)
        .maybeSingle();

      if (dbErr) {
        setError('حدث خطأ في الاستعلام. حاول مجدداً.');
        return;
      }
      if (!data) {
        setError('لم يُعثر على طلب بهذا الرمز. تأكد من الرمز وأعد المحاولة.');
        return;
      }
      setResult(data as RequestResult);
    } catch {
      setError('تعذّر الاتصال. تحقق من الإنترنت وأعد المحاولة.');
    } finally {
      setLoading(false);
    }
  };

  const getProgressStep = (status: string) => {
    const steps = ['pending', 'in_progress', 'completed'];
    return steps.indexOf(status);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-forward" size={24} color={Colors.black} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>تتبع حالة الطلب</Text>
          <Text style={styles.headerSub}>أدخل رمز الطلب لمعرفة حالته</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Search Box */}
        <View style={styles.searchCard}>
          <MaterialIcons name="search" size={32} color={Colors.black} style={{ marginBottom: 8 }} />
          <Text style={styles.searchTitle}>رمز الطلب</Text>
          <Text style={styles.searchSub}>
            الرمز يبدأ بـ YC- ويظهر في رسالة التأكيد
          </Text>
          <TextInput
            style={[styles.searchInput, error ? styles.searchInputError : null]}
            value={code}
            onChangeText={(v) => { setCode(v); setError(''); }}
            placeholder="مثال: YC-ABC123-XY45"
            placeholderTextColor={Colors.textMuted}
            autoCapitalize="characters"
            textAlign="center"
            onSubmitEditing={handleTrack}
          />
          {error ? (
            <View style={styles.errorRow}>
              <MaterialIcons name="error-outline" size={14} color={Colors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
          <TouchableOpacity
            style={[styles.trackBtn, loading && styles.trackBtnDisabled]}
            onPress={handleTrack}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={Colors.white} />
            ) : (
              <>
                <MaterialIcons name="track-changes" size={20} color={Colors.white} />
                <Text style={styles.trackBtnText}>تتبع الطلب</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Result */}
        {result ? (
          <View style={styles.resultCard}>
            {/* Code + Status Badge */}
            <View style={styles.resultTop}>
              <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[result.status] + '20', borderColor: STATUS_COLORS[result.status] }]}>
                <MaterialIcons name={STATUS_ICONS[result.status] as any} size={16} color={STATUS_COLORS[result.status]} />
                <Text style={[styles.statusLabel, { color: STATUS_COLORS[result.status] }]}>
                  {STATUS_LABELS[result.status]}
                </Text>
              </View>
              <Text style={styles.resultCode}>{result.request_code}</Text>
            </View>

            {/* Progress Bar */}
            {result.status !== 'cancelled' ? (
              <View style={styles.progressWrap}>
                {['pending', 'in_progress', 'completed'].map((step, idx) => {
                  const currentStep = getProgressStep(result.status);
                  const isActive = idx <= currentStep;
                  const isCurrent = idx === currentStep;
                  return (
                    <React.Fragment key={step}>
                      <View style={styles.progressStepWrap}>
                        <View style={[
                          styles.progressDot,
                          isActive ? styles.progressDotActive : styles.progressDotInactive,
                          isCurrent ? styles.progressDotCurrent : null,
                        ]}>
                          {isActive ? (
                            <MaterialIcons name="check" size={12} color={Colors.white} />
                          ) : null}
                        </View>
                        <Text style={[styles.progressLabel, isActive && styles.progressLabelActive]}>
                          {STATUS_LABELS[step]}
                        </Text>
                      </View>
                      {idx < 2 ? (
                        <View style={[styles.progressLine, isActive && idx < currentStep ? styles.progressLineActive : null]} />
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </View>
            ) : null}

            {/* Details */}
            <View style={styles.detailsBox}>
              <DetailRow icon="person" label="الاسم" value={result.name} />
              <DetailRow icon="build" label="الخدمة" value={result.service_type} />
              <DetailRow icon="description" label="التفاصيل" value={result.description} />
              <DetailRow
                icon="schedule"
                label="تاريخ الطلب"
                value={new Date(result.created_at).toLocaleDateString('ar-YE', {
                  year: 'numeric', month: 'long', day: 'numeric',
                  hour: '2-digit', minute: '2-digit',
                })}
              />
              {result.updated_at !== result.created_at ? (
                <DetailRow
                  icon="update"
                  label="آخر تحديث"
                  value={new Date(result.updated_at).toLocaleDateString('ar-YE', {
                    year: 'numeric', month: 'long', day: 'numeric',
                    hour: '2-digit', minute: '2-digit',
                  })}
                />
              ) : null}
            </View>

            {/* Admin Note */}
            {result.admin_notes ? (
              <View style={styles.adminNoteBox}>
                <View style={styles.adminNoteHeader}>
                  <MaterialIcons name="admin-panel-settings" size={16} color={Colors.accent} />
                  <Text style={styles.adminNoteTitle}>ملاحظة من المدير</Text>
                </View>
                <Text style={styles.adminNoteText}>{result.admin_notes}</Text>
              </View>
            ) : null}

            {/* Actions */}
            <TouchableOpacity
              style={styles.newSearchBtn}
              onPress={() => { setResult(null); setCode(''); }}
              activeOpacity={0.8}
            >
              <MaterialIcons name="refresh" size={18} color={Colors.black} />
              <Text style={styles.newSearchBtnText}>تتبع طلب آخر</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Hint */}
        {!result ? (
          <View style={styles.hintBox}>
            <MaterialIcons name="info-outline" size={18} color={Colors.textMuted} />
            <Text style={styles.hintText}>
              رمز الطلب يُرسل إليك بعد تقديم الطلب. ابحث عنه في رسالة التأكيد أو شاشة الطلبات في ملفك الشخصي.
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function DetailRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={detailStyles.row}>
      <Text style={detailStyles.value}>{value}</Text>
      <View style={detailStyles.labelWrap}>
        <MaterialIcons name={icon as any} size={14} color={Colors.textMuted} />
        <Text style={detailStyles.label}>{label}</Text>
      </View>
    </View>
  );
}

const detailStyles = StyleSheet.create({
  row: {
    flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 8,
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  labelWrap: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, flexShrink: 0 },
  label: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.black },
  value: { flex: 1, fontSize: FontSize.sm, color: Colors.textSecondary, textAlign: 'right', lineHeight: 20 },
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: Spacing.sm,
    paddingHorizontal: Spacing.md, paddingVertical: 14,
    borderBottomWidth: 2, borderBottomColor: Colors.black, backgroundColor: Colors.white,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: FontSize.lg, fontWeight: '800', color: Colors.black, textAlign: 'right' },
  headerSub: { fontSize: FontSize.xs, color: Colors.textMuted, textAlign: 'right' },
  content: { padding: Spacing.md, paddingBottom: 48 },
  searchCard: {
    backgroundColor: Colors.white, borderRadius: Radius.xl, borderWidth: 2, borderColor: Colors.black,
    padding: Spacing.lg, alignItems: 'center', marginBottom: Spacing.md, ...Shadow.strong,
  },
  searchTitle: { fontSize: FontSize.xl, fontWeight: '800', color: Colors.black, marginBottom: 4 },
  searchSub: { fontSize: FontSize.sm, color: Colors.textMuted, marginBottom: Spacing.md, textAlign: 'center' },
  searchInput: {
    width: '100%', borderWidth: 2, borderColor: Colors.black, borderRadius: Radius.md,
    paddingVertical: 14, paddingHorizontal: Spacing.md, fontSize: FontSize.base,
    color: Colors.black, backgroundColor: Colors.white, marginBottom: 6,
    letterSpacing: 1, fontWeight: '600', textAlign: 'center',
  },
  searchInputError: { borderColor: Colors.error },
  errorRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, marginBottom: 8 },
  errorText: { fontSize: FontSize.sm, color: Colors.error, fontWeight: '600' },
  trackBtn: {
    flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.black, borderRadius: Radius.md,
    paddingVertical: 14, paddingHorizontal: 48, gap: 8, marginTop: 4, ...Shadow.card,
  },
  trackBtnDisabled: { backgroundColor: '#555' },
  trackBtnText: { color: Colors.white, fontSize: FontSize.base, fontWeight: '800' },
  resultCard: {
    backgroundColor: Colors.white, borderRadius: Radius.xl, borderWidth: 2, borderColor: Colors.black,
    padding: Spacing.md, marginBottom: Spacing.md, ...Shadow.strong,
  },
  resultTop: {
    flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.md,
  },
  resultCode: { fontSize: FontSize.xs, color: Colors.textMuted, fontWeight: '700', letterSpacing: 1 },
  statusBadge: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 6,
    borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1.5,
  },
  statusLabel: { fontSize: FontSize.sm, fontWeight: '800' },
  // Progress Bar
  progressWrap: {
    flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.md, paddingVertical: Spacing.sm,
    backgroundColor: Colors.surface, borderRadius: Radius.md, paddingHorizontal: Spacing.sm,
  },
  progressStepWrap: { alignItems: 'center', gap: 4, minWidth: 70 },
  progressDot: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  progressDotActive: { backgroundColor: Colors.black },
  progressDotInactive: { backgroundColor: Colors.border },
  progressDotCurrent: { backgroundColor: Colors.accent },
  progressLabel: { fontSize: 10, color: Colors.textMuted, textAlign: 'center' },
  progressLabelActive: { color: Colors.black, fontWeight: '700' },
  progressLine: { flex: 1, height: 2, backgroundColor: Colors.border, marginBottom: 14 },
  progressLineActive: { backgroundColor: Colors.black },
  detailsBox: { marginBottom: Spacing.md },
  adminNoteBox: {
    backgroundColor: '#F0FFF4', borderRadius: Radius.md, padding: Spacing.md,
    borderWidth: 1.5, borderColor: Colors.accent + '60', marginBottom: Spacing.md,
  },
  adminNoteHeader: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 6, marginBottom: 6,
  },
  adminNoteTitle: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.accent },
  adminNoteText: { fontSize: FontSize.sm, color: Colors.textSecondary, textAlign: 'right', lineHeight: 20 },
  newSearchBtn: {
    flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 12, borderWidth: 1.5, borderColor: Colors.black, borderRadius: Radius.md,
  },
  newSearchBtnText: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.black },
  hintBox: {
    flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 8,
    backgroundColor: Colors.surface, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.border, padding: Spacing.md,
  },
  hintText: { flex: 1, fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'right', lineHeight: 20 },
});
