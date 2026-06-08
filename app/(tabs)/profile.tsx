/*
 * YemenChat - User Profile Screen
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
import { MaterialIcons, FontAwesome } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useAuth, useAlert } from '@/template';
import { useRequests } from '@/contexts/RequestsContext';
import { Colors, Spacing, FontSize, Radius, Shadow } from '@/constants/theme';
import { CONTACT, APP_CONFIG } from '@/constants/config';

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

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { showAlert } = useAlert();
  const { requests, loading, refreshRequests } = useRequests();
  const [loggingOut, setLoggingOut] = useState(false);

  const isAdmin = user?.email === 'khalidsalman7140@gmail.com';
  const handleTrack = () => router.push('/track');

  const handleLogout = () => {
    showAlert('تسجيل الخروج', 'هل تريد الخروج من حسابك؟', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'خروج',
        style: 'destructive',
        onPress: async () => {
          setLoggingOut(true);
          await logout();
          setLoggingOut(false);
        },
      },
    ]);
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.guestContainer}>
          <MaterialIcons name="account-circle" size={80} color={Colors.border} />
          <Text style={styles.guestTitle}>لم تسجل دخولك بعد</Text>
          <Text style={styles.guestSub}>
            سجل دخولك لمتابعة طلباتك وإدارة حسابك
          </Text>
          <TouchableOpacity
            style={styles.loginBtn}
            onPress={() => router.push('/login')}
            activeOpacity={0.8}
          >
            <Text style={styles.loginBtnText}>تسجيل الدخول</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.guestContinue}
            onPress={() => router.push('/(tabs)/request')}
          >
            <Text style={styles.guestContinueText}>المتابعة كضيف</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarWrap}>
            <Text style={styles.avatarText}>
              {(user.username || user.email || 'U')[0].toUpperCase()}
            </Text>
            {isAdmin && (
              <View style={styles.adminBadge}>
                <MaterialIcons name="verified" size={16} color={Colors.accent} />
              </View>
            )}
          </View>
          <Text style={styles.userName}>{user.username || 'مستخدم يمن شات'}</Text>
          <Text style={styles.userEmail}>{user.email}</Text>
          {isAdmin && (
            <View style={styles.adminPill}>
              <MaterialIcons name="admin-panel-settings" size={14} color={Colors.white} />
              <Text style={styles.adminPillText}>مدير المنصة</Text>
            </View>
          )}
        </View>

        {/* Admin Panel Button */}
        {isAdmin && (
          <TouchableOpacity
            style={styles.adminPanelBtn}
            onPress={() => router.push('/admin')}
            activeOpacity={0.8}
          >
            <MaterialIcons name="dashboard" size={22} color={Colors.white} />
            <Text style={styles.adminPanelBtnText}>لوحة التحكم الرئيسية</Text>
            <MaterialIcons name="arrow-back-ios" size={18} color={Colors.white} />
          </TouchableOpacity>
        )}

        {/* My Requests */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <TouchableOpacity onPress={refreshRequests}>
              <MaterialIcons name="refresh" size={20} color={Colors.accent} />
            </TouchableOpacity>
            <Text style={styles.sectionTitle}>طلباتي</Text>
          </View>

          {loading ? (
            <ActivityIndicator color={Colors.black} style={{ marginVertical: 24 }} />
          ) : requests.length === 0 ? (
            <View style={styles.emptyBox}>
              <MaterialIcons name="inbox" size={48} color={Colors.border} />
              <Text style={styles.emptyText}>لا توجد طلبات بعد</Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/request')}>
                <Text style={styles.emptyLink}>قدم طلبك الأول ←</Text>
              </TouchableOpacity>
            </View>
          ) : (
            requests.slice(0, 5).map((req) => (
              <View key={req.id} style={styles.requestCard}>
                <View style={styles.requestTop}>
                  <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[req.status] + '20' }]}>
                    <Text style={[styles.statusText, { color: STATUS_COLORS[req.status] }]}>
                      {STATUS_LABELS[req.status]}
                    </Text>
                  </View>
                  <Text style={styles.requestCode}>{req.request_code}</Text>
                </View>
                <Text style={styles.requestService}>{req.service_type}</Text>
                <Text style={styles.requestDesc} numberOfLines={2}>{req.description}</Text>
                <Text style={styles.requestDate}>
                  {new Date(req.created_at).toLocaleDateString('ar-YE', { year: 'numeric', month: 'long', day: 'numeric' })}
                </Text>
                {req.admin_notes ? (
                  <View style={styles.adminNoteBox}>
                    <MaterialIcons name="comment" size={12} color={Colors.accent} />
                    <Text style={styles.adminNoteText}>{req.admin_notes}</Text>
                  </View>
                ) : null}
              </View>
            ))
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>إجراءات سريعة</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/(tabs)/request')} activeOpacity={0.8}>
              <MaterialIcons name="add-circle-outline" size={28} color={Colors.black} />
              <Text style={styles.actionLabel}>طلب جديد</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard} onPress={() => Linking.openURL(CONTACT.whatsappLink)} activeOpacity={0.8}>
              <FontAwesome name="whatsapp" size={28} color={Colors.whatsapp} />
              <Text style={styles.actionLabel}>واتساب</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard} onPress={() => Linking.openURL(CONTACT.telegramLink)} activeOpacity={0.8}>
              <FontAwesome name="telegram" size={28} color={Colors.telegram} />
              <Text style={styles.actionLabel}>تليجرام</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/(tabs)/chat')} activeOpacity={0.8}>
              <MaterialIcons name="smart-toy" size={28} color={Colors.accent} />
              <Text style={styles.actionLabel}>المساعد AI</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard} onPress={handleTrack} activeOpacity={0.8}>
              <MaterialIcons name="track-changes" size={28} color={Colors.black} />
              <Text style={styles.actionLabel}>تتبع الطلب</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={handleLogout}
          disabled={loggingOut}
          activeOpacity={0.8}
        >
          {loggingOut ? (
            <ActivityIndicator color={Colors.error} />
          ) : (
            <>
              <MaterialIcons name="logout" size={20} color={Colors.error} />
              <Text style={styles.logoutText}>تسجيل الخروج</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  guestContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl,
  },
  guestTitle: { fontSize: FontSize.xl, fontWeight: '800', color: Colors.black, marginTop: Spacing.md, textAlign: 'center' },
  guestSub: { fontSize: FontSize.base, color: Colors.textMuted, textAlign: 'center', marginTop: 8, marginBottom: Spacing.xl, lineHeight: 22 },
  loginBtn: {
    backgroundColor: Colors.black, borderRadius: Radius.md, paddingVertical: 14, paddingHorizontal: 48, marginBottom: Spacing.sm,
    ...Shadow.card,
  },
  loginBtnText: { color: Colors.white, fontSize: FontSize.base, fontWeight: '800' },
  guestContinue: { paddingVertical: 10 },
  guestContinueText: { fontSize: FontSize.base, color: Colors.accent, fontWeight: '600', textDecorationLine: 'underline' },
  profileHeader: {
    alignItems: 'center', paddingVertical: Spacing.xl,
    borderBottomWidth: 2, borderBottomColor: Colors.black, backgroundColor: Colors.white,
  },
  avatarWrap: { position: 'relative', marginBottom: Spacing.sm },
  avatarText: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: Colors.black, color: Colors.white,
    fontSize: 32, fontWeight: '800', textAlign: 'center',
    lineHeight: 80, overflow: 'hidden',
  },
  adminBadge: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: Colors.white, borderRadius: 10,
    width: 20, height: 20, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: Colors.border,
  },
  userName: { fontSize: FontSize.xl, fontWeight: '800', color: Colors.black },
  userEmail: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 4 },
  adminPill: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 4,
    backgroundColor: Colors.accent, borderRadius: Radius.full,
    paddingHorizontal: 12, paddingVertical: 4, marginTop: 8,
  },
  adminPillText: { fontSize: FontSize.xs, color: Colors.white, fontWeight: '700' },
  adminPanelBtn: {
    flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.black, margin: Spacing.md, borderRadius: Radius.md,
    padding: Spacing.md, ...Shadow.strong,
  },
  adminPanelBtnText: { flex: 1, color: Colors.white, fontSize: FontSize.base, fontWeight: '800', textAlign: 'right', marginHorizontal: Spacing.sm },
  section: { paddingHorizontal: Spacing.md, marginTop: Spacing.md },
  sectionHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  sectionTitle: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.black },
  emptyBox: { alignItems: 'center', paddingVertical: Spacing.xl },
  emptyText: { fontSize: FontSize.base, color: Colors.textMuted, marginTop: 8 },
  emptyLink: { fontSize: FontSize.base, color: Colors.accent, fontWeight: '600', marginTop: 8, textDecorationLine: 'underline' },
  requestCard: {
    backgroundColor: Colors.white, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.black,
    padding: Spacing.md, marginBottom: Spacing.sm, ...Shadow.card,
  },
  requestTop: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  requestCode: { fontSize: FontSize.xs, color: Colors.textMuted, fontWeight: '600' },
  statusBadge: { borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 3 },
  statusText: { fontSize: FontSize.xs, fontWeight: '700' },
  requestService: { fontSize: FontSize.base, fontWeight: '700', color: Colors.black, textAlign: 'right', marginBottom: 4 },
  requestDesc: { fontSize: FontSize.sm, color: Colors.textSecondary, textAlign: 'right', lineHeight: 20 },
  requestDate: { fontSize: FontSize.xs, color: Colors.textMuted, textAlign: 'right', marginTop: 4 },
  adminNoteBox: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 4,
    backgroundColor: Colors.surface, borderRadius: Radius.sm, padding: 8, marginTop: 8,
    borderWidth: 1, borderColor: Colors.accent + '40',
  },
  adminNoteText: { fontSize: FontSize.xs, color: Colors.textSecondary, flex: 1, textAlign: 'right' },
  actionsGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: Spacing.sm },
  actionCard: {
    width: '47%', backgroundColor: Colors.white, borderRadius: Radius.md,
    borderWidth: 1.5, borderColor: Colors.black, padding: Spacing.md,
    alignItems: 'center', gap: 8, ...Shadow.card,
  },
  actionLabel: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.black },
  logoutBtn: {
    flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center',
    gap: 8, margin: Spacing.md, paddingVertical: 14,
    borderWidth: 1.5, borderColor: Colors.error, borderRadius: Radius.md,
  },
  logoutText: { fontSize: FontSize.base, fontWeight: '700', color: Colors.error },
});
