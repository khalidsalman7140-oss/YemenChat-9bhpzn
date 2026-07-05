/*
 * YemenChat - User Profile Screen
 * Features: Referral code, points, my requests, quick actions
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Linking,
  ActivityIndicator,
  Share,
  Clipboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons, FontAwesome } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth, useAlert, getSupabaseClient } from '@/template';
import { useRequests } from '@/contexts/RequestsContext';
import { Colors, Spacing, FontSize, Radius, Shadow } from '@/constants/theme';
import { CONTACT, APP_CONFIG } from '@/constants/config';
import { APP_REAL_LINK } from './chat';

const STATUS_COLORS: Record<string, string> = {
  pending: '#F59E0B', in_progress: '#3B82F6', completed: '#10B981', cancelled: '#EF4444',
};
const STATUS_LABELS: Record<string, string> = {
  pending: 'قيد الانتظار', in_progress: 'جاري التنفيذ', completed: 'مكتمل', cancelled: 'ملغي',
};

interface UserExtended {
  referral_code?: string;
  points?: number;
  referred_by?: string;
}

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { showAlert } = useAlert();
  const { requests, loading, refreshRequests } = useRequests();
  const [loggingOut, setLoggingOut] = useState(false);
  const [userExt, setUserExt] = useState<UserExtended>({});
  const [referralCount, setReferralCount] = useState(0);
  const [extLoading, setExtLoading] = useState(false);

  const isAdmin = user?.email === 'khalidsalman7140@gmail.com';

  useEffect(() => {
    if (user) loadExtendedProfile();
  }, [user]);

  const loadExtendedProfile = async () => {
    if (!user) return;
    setExtLoading(true);
    try {
      const client = getSupabaseClient();
      const [profileRes, refRes] = await Promise.all([
        client.from('user_profiles').select('referral_code, points, referred_by').eq('id', user.id).single(),
        client.from('referrals').select('id', { count: 'exact', head: true }).eq('referrer_id', user.id),
      ]);
      if (profileRes.data) setUserExt(profileRes.data);
      setReferralCount(refRes.count || 0);
    } catch {}
    finally { setExtLoading(false); }
  };

  const getMyReferralLink = () => {
    if (!userExt.referral_code) return APP_REAL_LINK;
    return `${APP_REAL_LINK}?ref=${userExt.referral_code}`;
  };

  const handleShareReferral = async () => {
    const link = getMyReferralLink();
    try {
      await Share.share({
        message: `🚀 انضم إلى يمن شات!\nاستخدم رابط الإحالة الخاص بي:\n${link}\n\nكود الإحالة: ${userExt.referral_code || ''}\n\nالمطور: خالد سلمان | واتساب: +967783701365`,
        url: link,
        title: 'يمن شات - يمنك الرقمي',
      });
    } catch {}
  };

  const copyReferralCode = () => {
    if (userExt.referral_code) {
      Clipboard.setString(userExt.referral_code);
      showAlert('تم النسخ', `تم نسخ كود الإحالة: ${userExt.referral_code}`);
    }
  };

  const handleLogout = () => {
    showAlert('تسجيل الخروج', 'هل تريد الخروج من حسابك؟', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'خروج', style: 'destructive',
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
          <Text style={styles.guestSub}>سجل دخولك لمتابعة طلباتك وكود الإحالة الخاص بك</Text>
          <TouchableOpacity style={styles.loginBtn} onPress={() => router.push('/login')} activeOpacity={0.8}>
            <Text style={styles.loginBtnText}>تسجيل الدخول</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.guestContinue} onPress={() => router.push('/(tabs)/request')}>
            <Text style={styles.guestContinueText}>المتابعة كضيف</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarWrap}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>
                {(user.username || user.email || 'U')[0].toUpperCase()}
              </Text>
            </View>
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

        {/* Points & Referral Stats */}
        <View style={styles.statsRow}>
          <View style={[styles.statBox, { borderColor: '#F59E0B' }]}>
            <MaterialIcons name="stars" size={20} color="#F59E0B" />
            <Text style={[styles.statValue, { color: '#F59E0B' }]}>{userExt.points || 0}</Text>
            <Text style={styles.statLabel}>نقطة</Text>
          </View>
          <View style={[styles.statBox, { borderColor: Colors.accent }]}>
            <MaterialIcons name="group-add" size={20} color={Colors.accent} />
            <Text style={[styles.statValue, { color: Colors.accent }]}>{referralCount}</Text>
            <Text style={styles.statLabel}>إحالة</Text>
          </View>
          <View style={[styles.statBox, { borderColor: '#3B82F6' }]}>
            <MaterialIcons name="assignment" size={20} color="#3B82F6" />
            <Text style={[styles.statValue, { color: '#3B82F6' }]}>{requests.length}</Text>
            <Text style={styles.statLabel}>طلب</Text>
          </View>
        </View>

        {/* ── REFERRAL CARD ── */}
        <View style={styles.referralCard}>
          <View style={styles.referralHeader}>
            <MaterialIcons name="redeem" size={20} color={Colors.accent} />
            <Text style={styles.referralTitle}>رابط الإحالة الخاص بك</Text>
          </View>
          <Text style={styles.referralDesc}>
            شارك رابطك مع أصدقائك واحصل على 10 نقطة لكل صديق ينضم!
          </Text>

          {extLoading ? (
            <ActivityIndicator color={Colors.accent} style={{ marginVertical: 12 }} />
          ) : (
            <>
              {/* Referral Code */}
              <TouchableOpacity style={styles.codeBox} onPress={copyReferralCode} activeOpacity={0.8}>
                <MaterialIcons name="content-copy" size={18} color={Colors.accent} />
                <Text style={styles.codeText}>{userExt.referral_code || '...'}</Text>
                <Text style={styles.codeTap}>اضغط للنسخ</Text>
              </TouchableOpacity>

              {/* Referral Link */}
              <View style={styles.refLinkBox}>
                <Text style={styles.refLinkText} numberOfLines={2}>{getMyReferralLink()}</Text>
              </View>

              {/* Share Buttons */}
              <View style={styles.refShareRow}>
                <TouchableOpacity style={styles.refShareBtn} onPress={handleShareReferral} activeOpacity={0.8}>
                  <MaterialIcons name="share" size={18} color={Colors.white} />
                  <Text style={styles.refShareBtnText}>مشاركة الرابط</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.refShareBtn, { backgroundColor: '#25D366' }]}
                  onPress={() => Linking.openURL(`https://wa.me/?text=${encodeURIComponent('انضم لمنصة يمن شات!\n' + getMyReferralLink())}`)}
                  activeOpacity={0.8}
                >
                  <FontAwesome name="whatsapp" size={18} color={Colors.white} />
                  <Text style={styles.refShareBtnText}>واتساب</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.refShareBtn, { backgroundColor: '#2AABEE' }]}
                  onPress={() => Linking.openURL(`https://t.me/share/url?url=${encodeURIComponent(getMyReferralLink())}&text=${encodeURIComponent('انضم لمنصة يمن شات!')}`)}
                  activeOpacity={0.8}
                >
                  <FontAwesome name="telegram" size={18} color={Colors.white} />
                  <Text style={styles.refShareBtnText}>تليجرام</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        {/* Admin Panel Button */}
        {isAdmin ? (
          <TouchableOpacity style={styles.adminPanelBtn} onPress={() => router.push('/admin')} activeOpacity={0.8}>
            <MaterialIcons name="dashboard" size={22} color={Colors.white} />
            <Text style={styles.adminPanelBtnText}>لوحة التحكم الرئيسية</Text>
            <MaterialIcons name="arrow-back-ios" size={18} color={Colors.white} />
          </TouchableOpacity>
        ) : null}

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
            <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/track')} activeOpacity={0.8}>
              <MaterialIcons name="track-changes" size={28} color={Colors.black} />
              <Text style={styles.actionLabel}>تتبع الطلب</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard} onPress={handleShareReferral} activeOpacity={0.8}>
              <MaterialIcons name="group-add" size={28} color="#7C3AED" />
              <Text style={styles.actionLabel}>إحالة صديق</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* App Real Link */}
        <View style={styles.appLinkCard}>
          <MaterialIcons name="link" size={18} color={Colors.accent} />
          <View style={{ flex: 1 }}>
            <Text style={styles.appLinkTitle}>رابط التطبيق الرسمي</Text>
            <Text style={styles.appLinkUrl} numberOfLines={1}>{APP_REAL_LINK}</Text>
          </View>
          <TouchableOpacity onPress={() => Linking.openURL(APP_REAL_LINK)} style={styles.appLinkBtn}>
            <MaterialIcons name="open-in-new" size={18} color={Colors.white} />
          </TouchableOpacity>
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} disabled={loggingOut} activeOpacity={0.8}>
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
  guestContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  guestTitle: { fontSize: FontSize.xl, fontWeight: '800', color: Colors.black, marginTop: Spacing.md, textAlign: 'center' },
  guestSub: { fontSize: FontSize.base, color: Colors.textMuted, textAlign: 'center', marginTop: 8, marginBottom: Spacing.xl, lineHeight: 22 },
  loginBtn: { backgroundColor: Colors.black, borderRadius: Radius.md, paddingVertical: 14, paddingHorizontal: 48, marginBottom: Spacing.sm, ...Shadow.card },
  loginBtnText: { color: Colors.white, fontSize: FontSize.base, fontWeight: '800' },
  guestContinue: { paddingVertical: 10 },
  guestContinueText: { fontSize: FontSize.base, color: Colors.accent, fontWeight: '600', textDecorationLine: 'underline' },
  profileHeader: { alignItems: 'center', paddingVertical: Spacing.xl, borderBottomWidth: 2, borderBottomColor: Colors.black, backgroundColor: Colors.white },
  avatarWrap: { position: 'relative', marginBottom: Spacing.sm },
  avatarCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.black, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 32, fontWeight: '800', color: Colors.white },
  adminBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: Colors.white, borderRadius: 10, width: 22, height: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  userName: { fontSize: FontSize.xl, fontWeight: '800', color: Colors.black },
  userEmail: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 4 },
  adminPill: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, backgroundColor: Colors.accent, borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 4, marginTop: 8 },
  adminPillText: { fontSize: FontSize.xs, color: Colors.white, fontWeight: '700' },
  statsRow: { flexDirection: 'row-reverse', paddingHorizontal: Spacing.md, gap: Spacing.sm, marginTop: Spacing.md },
  statBox: { flex: 1, alignItems: 'center', backgroundColor: Colors.white, borderRadius: Radius.md, borderWidth: 2, paddingVertical: 12, gap: 4, ...Shadow.card },
  statValue: { fontSize: FontSize.xl, fontWeight: '800' },
  statLabel: { fontSize: 10, color: Colors.textMuted },
  // Referral Card
  referralCard: { margin: Spacing.md, backgroundColor: Colors.white, borderRadius: Radius.lg, borderWidth: 2, borderColor: Colors.accent, padding: Spacing.md, ...Shadow.strong },
  referralHeader: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, marginBottom: 6 },
  referralTitle: { fontSize: FontSize.base, fontWeight: '800', color: Colors.black },
  referralDesc: { fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'right', marginBottom: Spacing.md, lineHeight: 20 },
  codeBox: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, backgroundColor: Colors.black, borderRadius: Radius.md, paddingVertical: 12, paddingHorizontal: Spacing.md, marginBottom: Spacing.sm },
  codeText: { flex: 1, fontSize: FontSize.base, fontWeight: '800', color: Colors.white, textAlign: 'center', letterSpacing: 2 },
  codeTap: { fontSize: 10, color: '#AAAAAA', fontWeight: '600' },
  refLinkBox: { backgroundColor: Colors.surface, borderRadius: Radius.sm, padding: Spacing.sm, marginBottom: Spacing.md, borderWidth: 1, borderColor: Colors.border },
  refLinkText: { fontSize: 11, color: Colors.accent, textAlign: 'right', lineHeight: 16 },
  refShareRow: { flexDirection: 'row-reverse', gap: 8 },
  refShareBtn: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: Colors.black, borderRadius: Radius.md, paddingVertical: 11 },
  refShareBtnText: { fontSize: 11, color: Colors.white, fontWeight: '700' },
  adminPanelBtn: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.black, margin: Spacing.md, borderRadius: Radius.md, padding: Spacing.md, ...Shadow.strong },
  adminPanelBtnText: { flex: 1, color: Colors.white, fontSize: FontSize.base, fontWeight: '800', textAlign: 'right', marginHorizontal: Spacing.sm },
  section: { paddingHorizontal: Spacing.md, marginTop: Spacing.sm },
  sectionHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  sectionTitle: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.black },
  emptyBox: { alignItems: 'center', paddingVertical: Spacing.xl },
  emptyText: { fontSize: FontSize.base, color: Colors.textMuted, marginTop: 8 },
  emptyLink: { fontSize: FontSize.base, color: Colors.accent, fontWeight: '600', marginTop: 8, textDecorationLine: 'underline' },
  requestCard: { backgroundColor: Colors.white, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.black, padding: Spacing.md, marginBottom: Spacing.sm, ...Shadow.card },
  requestTop: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  requestCode: { fontSize: FontSize.xs, color: Colors.textMuted, fontWeight: '600' },
  statusBadge: { borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 3 },
  statusText: { fontSize: FontSize.xs, fontWeight: '700' },
  requestService: { fontSize: FontSize.base, fontWeight: '700', color: Colors.black, textAlign: 'right', marginBottom: 4 },
  requestDesc: { fontSize: FontSize.sm, color: Colors.textSecondary, textAlign: 'right', lineHeight: 20 },
  requestDate: { fontSize: FontSize.xs, color: Colors.textMuted, textAlign: 'right', marginTop: 4 },
  adminNoteBox: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, backgroundColor: Colors.surface, borderRadius: Radius.sm, padding: 8, marginTop: 8, borderWidth: 1, borderColor: Colors.accent + '40' },
  adminNoteText: { fontSize: FontSize.xs, color: Colors.textSecondary, flex: 1, textAlign: 'right' },
  actionsGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: Spacing.sm, marginTop: Spacing.sm },
  actionCard: { width: '47%', backgroundColor: Colors.white, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.black, padding: Spacing.md, alignItems: 'center', gap: 8, ...Shadow.card },
  actionLabel: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.black },
  appLinkCard: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, marginHorizontal: Spacing.md, marginTop: Spacing.md, backgroundColor: Colors.surface, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.accent, padding: Spacing.md },
  appLinkTitle: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.black, textAlign: 'right' },
  appLinkUrl: { fontSize: 10, color: Colors.accent, textAlign: 'right' },
  appLinkBtn: { width: 36, height: 36, backgroundColor: Colors.black, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  logoutBtn: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 8, margin: Spacing.md, paddingVertical: 14, borderWidth: 1.5, borderColor: Colors.error, borderRadius: Radius.md },
  logoutText: { fontSize: FontSize.base, fontWeight: '700', color: Colors.error },
});
