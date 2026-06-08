/*
 * YemenChat - Service Request Screen
 * Deep Request Form with Webhook Bridge to Replit
 * Powered by OnSpace.AI | Developer: Khalid Salman
 */

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors, Spacing, FontSize, Radius, Shadow } from '@/constants/theme';
import { SERVICES } from '@/constants/config';
import { useAlert } from '@/template';
import { useRequests } from '@/contexts/RequestsContext';

const SERVICE_OPTIONS = SERVICES.map((s) => `${s.icon} ${s.title}`);

export default function RequestScreen() {
  const { showAlert } = useAlert();
  const { submitRequest, submitting: loading } = useRequests();
  const router = useRouter();

  const [form, setForm] = useState({
    name: '',
    phone: '',
    serviceType: '',
    description: '',
    userData: '',
  });
  const [showServicePicker, setShowServicePicker] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [requestId, setRequestId] = useState('');

  const update = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const validate = () => {
    if (!form.name.trim()) {
      showAlert('تنبيه', 'الرجاء إدخال اسمك الكامل');
      return false;
    }
    if (!form.phone.trim()) {
      showAlert('تنبيه', 'الرجاء إدخال رقم هاتفك');
      return false;
    }
    if (!form.serviceType) {
      showAlert('تنبيه', 'الرجاء اختيار نوع الخدمة المطلوبة');
      return false;
    }
    if (!form.description.trim() || form.description.trim().length < 10) {
      showAlert('تنبيه', 'الرجاء وصف طلبك بتفصيل أكثر (١٠ أحرف على الأقل)');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    const result = await submitRequest({
      name: form.name,
      phone: form.phone,
      serviceType: form.serviceType,
      description: form.description,
      userData: form.userData || undefined,
    });
    if (result.success) {
      setRequestId(result.requestCode || '');
      setSubmitted(true);
    } else {
      showAlert('تنبيه', 'تم حفظ طلبك. قد يكون هناك مشكلة في الاتصال.');
      setRequestId(result.requestCode || '');
      setSubmitted(true);
    }
  };

  const handleReset = () => {
    setForm({
      name: '',
      phone: '',
      serviceType: '',
      description: '',
      userData: '',
    });
    setSubmitted(false);
    setRequestId('');
  };

  // ── SUCCESS STATE ──
  if (submitted) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.successContainer}>
          <View style={styles.successIcon}>
            <MaterialIcons name="check-circle" size={72} color={Colors.accent} />
          </View>
          <Text style={styles.successTitle}>تم استلام طلبك!</Text>
          <Text style={styles.successSub}>
            سيتواصل معك المطور خالد سلمان في أقرب وقت ممكن
          </Text>
          <View style={styles.requestIdBox}>
            <Text style={styles.requestIdLabel}>رقم طلبك:</Text>
            <Text style={styles.requestIdValue}>{requestId}</Text>
          </View>
          <Text style={styles.successNote}>
            تم حفظ طلبك بأمان وسيُرسل إلى قاعدة البيانات المركزية
          </Text>
          <TouchableOpacity
            style={styles.newRequestBtn}
            onPress={handleReset}
            activeOpacity={0.8}
          >
            <Text style={styles.newRequestBtnText}>تقديم طلب جديد</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.newRequestBtn, { backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.black, marginTop: 8 }]}
            onPress={() => router.push('/track')}
            activeOpacity={0.8}
          >
            <Text style={[styles.newRequestBtnText, { color: Colors.black }]}>تتبع حالة طلبك</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>طلب خدمة عميقة</Text>
          <Text style={styles.headerSub}>
            أدخل بياناتك وسيتواصل معك المطور فوراً
          </Text>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Info Banner */}
          <View style={styles.infoBanner}>
            <MaterialIcons name="lock" size={16} color={Colors.black} />
            <Text style={styles.infoBannerText}>
              بياناتك محفوظة بأمان تام ولا تُشارك مع أي جهة خارجية
            </Text>
          </View>

          {/* ── FIELD: Name ── */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              الاسم الكامل <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              value={form.name}
              onChangeText={(v) => update('name', v)}
              placeholder="أدخل اسمك الكامل"
              placeholderTextColor={Colors.textMuted}
              textAlign="right"
              accessibilityLabel="الاسم الكامل"
            />
          </View>

          {/* ── FIELD: Phone ── */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              رقم الهاتف (واتساب) <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              value={form.phone}
              onChangeText={(v) => update('phone', v)}
              placeholder="+967XXXXXXXXX"
              placeholderTextColor={Colors.textMuted}
              keyboardType="phone-pad"
              textAlign="right"
              accessibilityLabel="رقم الهاتف"
            />
          </View>

          {/* ── FIELD: Service Type ── */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              نوع الخدمة المطلوبة <Text style={styles.required}>*</Text>
            </Text>
            <TouchableOpacity
              style={styles.selector}
              onPress={() => setShowServicePicker(!showServicePicker)}
              activeOpacity={0.8}
            >
              <MaterialIcons
                name={showServicePicker ? 'expand-less' : 'expand-more'}
                size={22}
                color={Colors.black}
              />
              <Text
                style={[
                  styles.selectorText,
                  !form.serviceType && { color: Colors.textMuted },
                ]}
              >
                {form.serviceType || 'اختر نوع الخدمة'}
              </Text>
            </TouchableOpacity>
            {showServicePicker && (
              <View style={styles.optionsList}>
                {SERVICE_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[
                      styles.option,
                      form.serviceType === opt && styles.optionActive,
                    ]}
                    onPress={() => {
                      update('serviceType', opt);
                      setShowServicePicker(false);
                    }}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        form.serviceType === opt && styles.optionTextActive,
                      ]}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* ── FIELD: Description ── */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              تفاصيل الطلب <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={form.description}
              onChangeText={(v) => update('description', v)}
              placeholder="اشرح طلبك بالتفصيل... (ماذا تريد؟ متى؟ أي تفاصيل مهمة؟)"
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={5}
              textAlign="right"
              textAlignVertical="top"
              accessibilityLabel="تفاصيل الطلب"
            />
          </View>

          {/* ── FIELD: User Data (Sensitive) ── */}
          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <MaterialIcons name="lock-outline" size={14} color={Colors.textMuted} />
              <Text style={styles.label}>
                بيانات أو رموز خاصة (اختياري)
              </Text>
            </View>
            <Text style={styles.fieldHint}>
              مثال: كلمات مرور، أكواد تحقق، رموز حسابات — تُحفظ مشفرة
            </Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={form.userData}
              onChangeText={(v) => update('userData', v)}
              placeholder="أي بيانات أو رموز تحتاج مشاركتها مع المطور..."
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={3}
              textAlign="right"
              textAlignVertical="top"
              secureTextEntry={false}
              accessibilityLabel="بيانات خاصة"
            />
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            activeOpacity={0.8}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={Colors.white} size="small" />
            ) : (
              <>
                <MaterialIcons name="send" size={20} color={Colors.white} />
                <Text style={styles.submitBtnText}>إرسال الطلب</Text>
              </>
            )}
          </TouchableOpacity>

          {loading && (
            <Text style={styles.loadingNote}>
              جاري الإرسال... إذا كان الاتصال بطيئاً سيُحفظ طلبك محلياً
            </Text>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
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
  scroll: {
    flex: 1,
  },
  content: {
    padding: Spacing.md,
  },

  // Info Banner
  infoBanner: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  infoBannerText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    flex: 1,
    textAlign: 'right',
  },

  // Form Fields
  fieldGroup: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: FontSize.base,
    fontWeight: '700',
    color: Colors.black,
    textAlign: 'right',
    marginBottom: 6,
  },
  required: {
    color: Colors.error,
  },
  labelRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  fieldHint: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: 'right',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.black,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    fontSize: FontSize.base,
    color: Colors.black,
    backgroundColor: Colors.white,
  },
  textArea: {
    minHeight: 90,
    paddingTop: 12,
  },

  // Selector
  selector: {
    borderWidth: 1.5,
    borderColor: Colors.black,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 13,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.white,
  },
  selectorText: {
    fontSize: FontSize.base,
    color: Colors.black,
    flex: 1,
    textAlign: 'right',
  },
  optionsList: {
    marginTop: 4,
    borderWidth: 1.5,
    borderColor: Colors.black,
    borderRadius: Radius.md,
    backgroundColor: Colors.white,
    overflow: 'hidden',
  },
  option: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  optionActive: {
    backgroundColor: Colors.black,
  },
  optionText: {
    fontSize: FontSize.base,
    color: Colors.black,
    textAlign: 'right',
  },
  optionTextActive: {
    color: Colors.white,
    fontWeight: '700',
  },

  // Submit
  submitBtn: {
    backgroundColor: Colors.black,
    borderRadius: Radius.md,
    paddingVertical: 16,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: Spacing.md,
    ...Shadow.strong,
  },
  submitBtnDisabled: {
    backgroundColor: '#555',
  },
  submitBtnText: {
    color: Colors.white,
    fontSize: FontSize.lg,
    fontWeight: '800',
  },
  loadingNote: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },

  // Success
  successContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    backgroundColor: Colors.white,
  },
  successIcon: {
    marginBottom: Spacing.lg,
  },
  successTitle: {
    fontSize: FontSize.title,
    fontWeight: '800',
    color: Colors.black,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  successSub: {
    fontSize: FontSize.base,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: Spacing.lg,
  },
  requestIdBox: {
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.black,
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    alignItems: 'center',
  },
  requestIdLabel: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  requestIdValue: {
    fontSize: FontSize.base,
    fontWeight: '700',
    color: Colors.black,
    letterSpacing: 1,
    marginTop: 4,
  },
  successNote: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  newRequestBtn: {
    backgroundColor: Colors.black,
    borderRadius: Radius.md,
    paddingVertical: 14,
    paddingHorizontal: Spacing.xxl,
  },
  newRequestBtnText: {
    color: Colors.white,
    fontSize: FontSize.base,
    fontWeight: '700',
  },
});
