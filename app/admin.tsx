/*
 * YemenChat - Admin Dashboard (Enhanced)
 * Real Stats: Users + Requests + Sortable Table
 * Protected by: khalidsalman7140@gmail.com + PIN
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  RefreshControl,
  Linking,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useAuth, useAlert, getSupabaseClient } from '@/template';
import { useRequests, ServiceRequest } from '@/contexts/RequestsContext';
import { Colors, Spacing, FontSize, Radius, Shadow } from '@/constants/theme';

const ADMIN_EMAIL = 'khalidsalman7140@gmail.com';
const ADMIN_PIN = 'khaildsalman714094812';

const STATUS_COLORS: Record<string, string> = {
  pending: '#F59E0B',
  in_progress: '#3B82F6',
  completed: '#10B981',
  cancelled: '#EF4444',
};
const STATUS_LABELS: Record<string, string> = {
  pending: 'انتظار',
  in_progress: 'جاري',
  completed: 'مكتمل',
  cancelled: 'ملغي',
};

type SortField = 'created_at' | 'name' | 'status' | 'service_type';
type SortDir = 'asc' | 'desc';

interface PlatformStats {
  totalUsers: number;
  totalRequests: number;
  pendingRequests: number;
  completedRequests: number;
  totalProjects: number;
  todayRequests: number;
}

export default function AdminScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { showAlert } = useAlert();
  const { allRequests, loading, refreshRequests, updateRequestStatus } = useRequests();

  const [pinVerified, setPinVerified] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchText, setSearchText] = useState('');
  const [updating, setUpdating] = useState(false);
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [platformStats, setPlatformStats] = useState<PlatformStats>({
    totalUsers: 0, totalRequests: 0, pendingRequests: 0,
    completedRequests: 0, totalProjects: 0, todayRequests: 0,
  });
  const [statsLoading, setStatsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [newRequestCount, setNewRequestCount] = useState(0);
  const [lastCheckTime, setLastCheckTime] = useState(new Date());
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadPlatformStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const client = getSupabaseClient();
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [usersRes, requestsRes, projectsRes, todayRes] = await Promise.all([
        client.from('user_profiles').select('id', { count: 'exact', head: true }),
        client.from('service_requests').select('id, status', { count: 'exact' }),
        client.from('ai_projects').select('id', { count: 'exact', head: true }),
        client.from('service_requests')
          .select('id', { count: 'exact', head: true })
          .gte('created_at', today.toISOString()),
      ]);

      const requests = requestsRes.data || [];
      setPlatformStats({
        totalUsers: usersRes.count || 0,
        totalRequests: requestsRes.count || 0,
        pendingRequests: requests.filter((r: any) => r.status === 'pending').length,
        completedRequests: requests.filter((r: any) => r.status === 'completed').length,
        totalProjects: projectsRes.count || 0,
        todayRequests: todayRes.count || 0,
      });
    } catch (e) {
      console.error('Stats error:', e);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // Poll for new requests every 30 seconds
  const checkNewRequests = useCallback(async () => {
    if (!pinVerified) return;
    try {
      const client = getSupabaseClient();
      const { count } = await client
        .from('service_requests')
        .select('id', { count: 'exact', head: true })
        .gt('created_at', lastCheckTime.toISOString());
      if (count && count > 0) {
        setNewRequestCount((prev) => prev + count);
        refreshRequests();
        loadPlatformStats();
      }
    } catch {}
  }, [pinVerified, lastCheckTime]);

  useEffect(() => {
    if (pinVerified) {
      refreshRequests();
      loadPlatformStats();
      setLastCheckTime(new Date());
      pollRef.current = setInterval(checkNewRequests, 30000);
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [pinVerified]);

  // CSV Export
  const exportCSV = useCallback(async () => {
    if (allRequests.length === 0) {
      showAlert('تنبيه', 'لا توجد طلبات للتصدير');
      return;
    }
    const header = 'رمز الطلب,الاسم,الهاتف,نوع الخدمة,التفاصيل,الحالة,التاريخ,ملاحظات المدير';
    const rows = allRequests.map((r) =>
      [
        r.request_code,
        `"${r.name.replace(/"/g, "'")}"`,
        r.phone,
        `"${r.service_type.replace(/"/g, "'")}"`,
        `"${r.description.replace(/"/g, "'").replace(/\n/g, ' ')}"`,
        r.status,
        new Date(r.created_at).toLocaleString('ar-YE'),
        `"${(r.admin_notes || '').replace(/"/g, "'")}"`,
      ].join(',')
    );
    const csv = [header, ...rows].join('\n');
    try {
      await Share.share({
        message: csv,
        title: `يمن_شات_طلبات_${new Date().toISOString().slice(0, 10)}.csv`,
      });
    } catch (e: any) {
      showAlert('خطأ', e.message || 'فشل التصدير');
    }
  }, [allRequests]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refreshRequests(), loadPlatformStats()]);
    setRefreshing(false);
  }, []);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  // Auth check
  if (!user || user.email !== ADMIN_EMAIL) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.deniedContainer}>
          <MaterialIcons name="block" size={64} color={Colors.error} />
          <Text style={styles.deniedTitle}>وصول مرفوض</Text>
          <Text style={styles.deniedSub}>هذه الصفحة خاصة بالمدير فقط</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>العودة</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // PIN verification
  if (!pinVerified) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.pinContainer}>
          <Image
            source={require('@/assets/images/khalid-salman.jpg')}
            style={styles.adminPhoto}
            contentFit="cover"
          />
          <Text style={styles.pinTitle}>لوحة تحكم المدير</Text>
          <Text style={styles.pinSub}>أدخل رمز الدخول للمتابعة</Text>
          <TextInput
            style={[styles.pinInput, pinError ? styles.pinInputError : null]}
            value={pin}
            onChangeText={(v) => { setPin(v); setPinError(''); }}
            placeholder="أدخل رمز الدخول"
            placeholderTextColor={Colors.textMuted}
            secureTextEntry
            textAlign="center"
            autoCapitalize="none"
          />
          {pinError ? <Text style={styles.pinErrorText}>{pinError}</Text> : null}
          <TouchableOpacity
            style={styles.pinBtn}
            onPress={() => {
              if (pin === ADMIN_PIN) setPinVerified(true);
              else { setPinError('رمز الدخول غير صحيح'); setPin(''); }
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.pinBtnText}>دخول لوحة التحكم</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.pinCancelText}>إلغاء والعودة</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Filter + sort
  const filtered = allRequests
    .filter((r) => {
      const matchStatus = filterStatus === 'all' || r.status === filterStatus;
      const q = searchText.toLowerCase();
      const matchSearch = !q ||
        r.name.toLowerCase().includes(q) ||
        r.phone.includes(q) ||
        r.request_code.toLowerCase().includes(q) ||
        r.service_type.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    })
    .sort((a, b) => {
      let cmp = 0;
      if (sortField === 'created_at') cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      else if (sortField === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortField === 'status') cmp = a.status.localeCompare(b.status);
      else if (sortField === 'service_type') cmp = a.service_type.localeCompare(b.service_type);
      return sortDir === 'asc' ? cmp : -cmp;
    });

  // Clear new request notification when viewed
  const handleClearNotif = () => {
    setNewRequestCount(0);
    setLastCheckTime(new Date());
  };

  const SortIcon = ({ field }: { field: SortField }) =>
    sortField === field ? (
      <MaterialIcons name={sortDir === 'asc' ? 'arrow-upward' : 'arrow-downward'} size={12} color={Colors.white} />
    ) : (
      <MaterialIcons name="unfold-more" size={12} color="rgba(255,255,255,0.5)" />
    );

  const handleUpdateStatus = async (status: ServiceRequest['status']) => {
    if (!selectedRequest) return;
    setUpdating(true);
    await updateRequestStatus(selectedRequest.id, status, adminNote || undefined);
    setUpdating(false);
    setSelectedRequest(null);
    setAdminNote('');
    showAlert('تم التحديث', `تم تغيير حالة الطلب إلى: ${STATUS_LABELS[status]}`);
    loadPlatformStats();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backIconBtn}>
          <MaterialIcons name="arrow-forward" size={24} color={Colors.white} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>لوحة التحكم</Text>
          <Text style={styles.headerSub}>مرحباً، خالد سلمان ✓</Text>
        </View>
        {/* Notification Bell */}
        <TouchableOpacity onPress={handleClearNotif} style={styles.notifBtn}>
          <MaterialIcons name="notifications" size={24} color={Colors.white} />
          {newRequestCount > 0 ? (
            <View style={styles.notifBadge}>
              <Text style={styles.notifBadgeText}>{newRequestCount}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
        {/* Export CSV */}
        <TouchableOpacity onPress={exportCSV} style={styles.exportBtn}>
          <MaterialIcons name="file-download" size={22} color={Colors.white} />
        </TouchableOpacity>
        {/* Public App Link */}
        <TouchableOpacity
          style={styles.publicLinkBtn}
          onPress={() => Linking.openURL('https://yemenchat.onspace.app')}
          activeOpacity={0.8}
        >
          <MaterialIcons name="open-in-new" size={16} color={Colors.white} />
          <Text style={styles.publicLinkText}>نشرة</Text>
        </TouchableOpacity>
        <Image source={require('@/assets/images/khalid-salman.jpg')} style={styles.adminAvatarSmall} contentFit="cover" />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.black} />}
      >
        {/* ── PLATFORM STATS ── */}
        <View style={styles.sectionLabel}>
          <MaterialIcons name="bar-chart" size={16} color={Colors.black} />
          <Text style={styles.sectionLabelText}>إحصائيات المنصة الحقيقية</Text>
          {statsLoading ? <ActivityIndicator size="small" color={Colors.black} style={{ marginRight: 8 }} /> : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsScroll}>
          <StatCard label="المستخدمون" value={platformStats.totalUsers} icon="people" color="#3B82F6" />
          <StatCard label="إجمالي الطلبات" value={platformStats.totalRequests} icon="assignment" color={Colors.black} />
          <StatCard label="طلبات اليوم" value={platformStats.todayRequests} icon="today" color="#8B5CF6" />
          <StatCard label="قيد الانتظار" value={platformStats.pendingRequests} icon="pending" color="#F59E0B" />
          <StatCard label="مكتملة" value={platformStats.completedRequests} icon="task-alt" color="#10B981" />
          <StatCard label="مشاريع AI" value={platformStats.totalProjects} icon="rocket-launch" color={Colors.accent} />
        </ScrollView>

        {/* ── SEARCH ── */}
        <View style={styles.searchWrap}>
          <MaterialIcons name="search" size={20} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={searchText}
            onChangeText={setSearchText}
            placeholder="ابحث بالاسم، هاتف، رمز الطلب، الخدمة..."
            placeholderTextColor={Colors.textMuted}
            textAlign="right"
          />
          {searchText ? (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <MaterialIcons name="close" size={20} color={Colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* ── STATUS FILTER ── */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {[
            { key: 'all', label: `الكل (${allRequests.length})` },
            { key: 'pending', label: `انتظار (${allRequests.filter(r => r.status === 'pending').length})` },
            { key: 'in_progress', label: `جاري (${allRequests.filter(r => r.status === 'in_progress').length})` },
            { key: 'completed', label: `مكتمل (${allRequests.filter(r => r.status === 'completed').length})` },
            { key: 'cancelled', label: `ملغي (${allRequests.filter(r => r.status === 'cancelled').length})` },
          ].map((f) => (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterBtn, filterStatus === f.key && styles.filterBtnActive]}
              onPress={() => setFilterStatus(f.key)}
            >
              <Text style={[styles.filterText, filterStatus === f.key && styles.filterTextActive]}>{f.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ── TABLE HEADER ── */}
        <View style={styles.tableHeader}>
          <TouchableOpacity style={[styles.thCell, { flex: 1.5 }]} onPress={() => handleSort('name')}>
            <Text style={styles.thText}>الاسم</Text>
            <SortIcon field="name" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.thCell} onPress={() => handleSort('service_type')}>
            <Text style={styles.thText}>الخدمة</Text>
            <SortIcon field="service_type" />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.thCell, { flex: 0.9 }]} onPress={() => handleSort('status')}>
            <Text style={styles.thText}>الحالة</Text>
            <SortIcon field="status" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.thCell} onPress={() => handleSort('created_at')}>
            <Text style={styles.thText}>التاريخ</Text>
            <SortIcon field="created_at" />
          </TouchableOpacity>
        </View>

        {/* ── TABLE ROWS ── */}
        {loading ? (
          <ActivityIndicator color={Colors.black} style={{ marginVertical: 40 }} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <MaterialIcons name="inbox" size={56} color={Colors.border} />
            <Text style={styles.emptyText}>لا توجد طلبات</Text>
          </View>
        ) : (
          filtered.map((req, idx) => (
            <TouchableOpacity
              key={req.id}
              style={[styles.tableRow, idx % 2 === 0 && styles.tableRowAlt]}
              onPress={() => { setSelectedRequest(req); setAdminNote(req.admin_notes || ''); }}
              activeOpacity={0.75}
            >
              <View style={[styles.tdCell, { flex: 1.5 }]}>
                <Text style={styles.tdName} numberOfLines={1}>{req.name}</Text>
                <Text style={styles.tdPhone}>{req.phone}</Text>
                {req.user_data ? <MaterialIcons name="lock" size={10} color={Colors.error} /> : null}
              </View>
              <View style={styles.tdCell}>
                <Text style={styles.tdService} numberOfLines={2}>{req.service_type.replace(/^[^ ]+ /, '')}</Text>
              </View>
              <View style={[styles.tdCell, { flex: 0.9 }]}>
                <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[req.status] }]} />
                <Text style={[styles.tdStatus, { color: STATUS_COLORS[req.status] }]}>
                  {STATUS_LABELS[req.status]}
                </Text>
              </View>
              <View style={styles.tdCell}>
                <Text style={styles.tdDate}>
                  {new Date(req.created_at).toLocaleDateString('ar', { month: 'short', day: 'numeric' })}
                </Text>
                <Text style={styles.tdTime}>
                  {new Date(req.created_at).toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            </TouchableOpacity>
          ))
        )}

        <Text style={styles.tableFooter}>
          يعرض {filtered.length} من {allRequests.length} طلب
        </Text>
      </ScrollView>

      {/* Request Detail Modal */}
      <Modal visible={!!selectedRequest} animationType="slide" transparent onRequestClose={() => setSelectedRequest(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setSelectedRequest(null)}>
                <MaterialIcons name="close" size={24} color={Colors.black} />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>تفاصيل الطلب</Text>
            </View>
            {selectedRequest ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.modalBadgeRow}>
                  <View style={[styles.modalStatusBadge, { backgroundColor: STATUS_COLORS[selectedRequest.status] + '20' }]}>
                    <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[selectedRequest.status] }]} />
                    <Text style={[styles.modalStatusText, { color: STATUS_COLORS[selectedRequest.status] }]}>
                      {STATUS_LABELS[selectedRequest.status]}
                    </Text>
                  </View>
                  <Text style={styles.modalCode}>{selectedRequest.request_code}</Text>
                </View>

                <DetailRow label="الاسم" value={selectedRequest.name} />
                <DetailRow label="الهاتف" value={selectedRequest.phone} />
                <DetailRow label="الخدمة" value={selectedRequest.service_type} />
                <DetailRow label="التفاصيل" value={selectedRequest.description} />
                {selectedRequest.user_data ? (
                  <DetailRow label="بيانات خاصة" value={selectedRequest.user_data} sensitive />
                ) : null}
                <DetailRow label="التاريخ" value={new Date(selectedRequest.created_at).toLocaleString('ar-YE')} />
                {selectedRequest.admin_notes ? (
                  <DetailRow label="ملاحظة سابقة" value={selectedRequest.admin_notes} />
                ) : null}

                <Text style={styles.noteLabel}>ملاحظة للمستخدم:</Text>
                <TextInput
                  style={styles.noteInput}
                  value={adminNote}
                  onChangeText={setAdminNote}
                  placeholder="أضف ملاحظة للمستخدم (اختياري)"
                  placeholderTextColor={Colors.textMuted}
                  multiline numberOfLines={3}
                  textAlign="right" textAlignVertical="top"
                />

                <Text style={styles.noteLabel}>تغيير الحالة:</Text>
                <View style={styles.statusBtns}>
                  {(['pending', 'in_progress', 'completed', 'cancelled'] as const).map((s) => (
                    <TouchableOpacity
                      key={s}
                      style={[
                        styles.statusBtn,
                        { borderColor: STATUS_COLORS[s] },
                        selectedRequest.status === s && { backgroundColor: STATUS_COLORS[s] },
                      ]}
                      onPress={() => handleUpdateStatus(s)}
                      disabled={updating}
                    >
                      {updating ? (
                        <ActivityIndicator size="small" color={selectedRequest.status === s ? Colors.white : STATUS_COLORS[s]} />
                      ) : (
                        <Text style={[
                          styles.statusBtnText,
                          { color: selectedRequest.status === s ? Colors.white : STATUS_COLORS[s] },
                        ]}>
                          {STATUS_LABELS[s]}
                        </Text>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={{ height: 32 }} />
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function StatCard({ label, value, icon, color }: { label: string; value: number; icon: string; color: string }) {
  return (
    <View style={[statStyles.card, { borderColor: color }]}>
      <MaterialIcons name={icon as any} size={22} color={color} />
      <Text style={[statStyles.value, { color }]}>{value.toLocaleString('ar')}</Text>
      <Text style={statStyles.label}>{label}</Text>
    </View>
  );
}

function DetailRow({ label, value, sensitive }: { label: string; value: string; sensitive?: boolean }) {
  return (
    <View style={detailStyles.row}>
      <Text style={detailStyles.value}>{value}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 0 }}>
        {sensitive ? <MaterialIcons name="lock" size={12} color={Colors.error} /> : null}
        <Text style={detailStyles.label}>{label}:</Text>
      </View>
    </View>
  );
}

const statStyles = StyleSheet.create({
  card: {
    width: 110, alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.white, borderRadius: Radius.md, borderWidth: 2,
    paddingVertical: 14, paddingHorizontal: 8, ...Shadow.card, marginRight: 8,
  },
  value: { fontSize: FontSize.xl, fontWeight: '800', marginTop: 4 },
  label: { fontSize: 10, color: Colors.textMuted, textAlign: 'center', marginTop: 2 },
});

const detailStyles = StyleSheet.create({
  row: {
    flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 6,
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  label: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.black },
  value: { flex: 1, fontSize: FontSize.sm, color: Colors.textSecondary, textAlign: 'right' },
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  deniedContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  deniedTitle: { fontSize: FontSize.xl, fontWeight: '800', color: Colors.error, marginTop: Spacing.md },
  deniedSub: { fontSize: FontSize.base, color: Colors.textMuted, marginTop: 8, marginBottom: Spacing.xl },
  backBtn: { backgroundColor: Colors.black, borderRadius: Radius.md, paddingVertical: 14, paddingHorizontal: 48 },
  backBtnText: { color: Colors.white, fontSize: FontSize.base, fontWeight: '800' },
  pinContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  adminPhoto: { width: 100, height: 100, borderRadius: 50, borderWidth: 3, borderColor: Colors.black, marginBottom: Spacing.md },
  pinTitle: { fontSize: FontSize.xl, fontWeight: '800', color: Colors.black, marginBottom: 8 },
  pinSub: { fontSize: FontSize.base, color: Colors.textMuted, marginBottom: Spacing.lg },
  pinInput: {
    width: '100%', borderWidth: 2, borderColor: Colors.black, borderRadius: Radius.md,
    paddingVertical: 14, paddingHorizontal: Spacing.md, fontSize: FontSize.base,
    color: Colors.black, backgroundColor: Colors.white, marginBottom: 8,
  },
  pinInputError: { borderColor: Colors.error },
  pinErrorText: { color: Colors.error, fontSize: FontSize.sm, marginBottom: Spacing.sm },
  pinBtn: {
    width: '100%', backgroundColor: Colors.black, borderRadius: Radius.md,
    paddingVertical: 15, alignItems: 'center', marginBottom: Spacing.sm, ...Shadow.card,
  },
  pinBtnText: { color: Colors.white, fontSize: FontSize.base, fontWeight: '800' },
  pinCancelText: { fontSize: FontSize.base, color: Colors.textMuted, marginTop: 8 },
  header: {
    flexDirection: 'row-reverse', alignItems: 'center',
    backgroundColor: Colors.black, paddingHorizontal: Spacing.md, paddingVertical: 14, gap: Spacing.sm,
  },
  backIconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  notifBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  notifBadge: {
    position: 'absolute', top: 4, right: 4,
    backgroundColor: '#EF4444', borderRadius: 8, minWidth: 16, height: 16,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3,
  },
  notifBadgeText: { fontSize: 9, color: Colors.white, fontWeight: '800' },
  exportBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  publicLinkBtn: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 3,
    backgroundColor: '#1D4ED8', borderRadius: Radius.sm,
    paddingHorizontal: 8, paddingVertical: 5,
  },
  publicLinkText: { fontSize: 10, color: Colors.white, fontWeight: '700' },
  headerInfo: { flex: 1 },
  headerTitle: { fontSize: FontSize.lg, fontWeight: '800', color: Colors.white, textAlign: 'right' },
  headerSub: { fontSize: FontSize.xs, color: '#AAAAAA', textAlign: 'right' },
  adminAvatarSmall: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: Colors.white },
  sectionLabel: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 6,
    paddingHorizontal: Spacing.md, paddingTop: Spacing.md, paddingBottom: Spacing.xs,
  },
  sectionLabelText: { flex: 1, fontSize: FontSize.base, fontWeight: '700', color: Colors.black, textAlign: 'right' },
  statsScroll: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  searchWrap: {
    flexDirection: 'row-reverse', alignItems: 'center', marginHorizontal: Spacing.md,
    marginVertical: Spacing.sm, borderWidth: 1.5, borderColor: Colors.black,
    borderRadius: Radius.md, backgroundColor: Colors.white, paddingHorizontal: Spacing.sm, gap: 6,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: FontSize.base, color: Colors.black },
  filterRow: { flexDirection: 'row-reverse', paddingHorizontal: Spacing.md, gap: Spacing.xs, paddingBottom: Spacing.sm },
  filterBtn: {
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: Radius.full, borderWidth: 1.5, borderColor: Colors.black,
  },
  filterBtnActive: { backgroundColor: Colors.black },
  filterText: { fontSize: FontSize.xs, fontWeight: '600', color: Colors.black },
  filterTextActive: { color: Colors.white },
  tableHeader: {
    flexDirection: 'row-reverse', backgroundColor: Colors.black,
    paddingHorizontal: Spacing.md, paddingVertical: 8,
    marginHorizontal: Spacing.md, borderRadius: Radius.sm,
    marginBottom: 2,
  },
  thCell: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', gap: 2 },
  thText: { fontSize: 10, fontWeight: '700', color: Colors.white },
  tableRow: {
    flexDirection: 'row-reverse', alignItems: 'flex-start',
    paddingHorizontal: Spacing.md, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
    backgroundColor: Colors.white,
  },
  tableRowAlt: { backgroundColor: '#F8FAFC' },
  tdCell: { flex: 1, paddingHorizontal: 2 },
  tdName: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.black, textAlign: 'right' },
  tdPhone: { fontSize: 10, color: Colors.textMuted, textAlign: 'right' },
  tdService: { fontSize: 10, color: Colors.textSecondary, textAlign: 'right', lineHeight: 14 },
  tdStatus: { fontSize: 10, fontWeight: '700', textAlign: 'right' },
  tdDate: { fontSize: 10, color: Colors.black, fontWeight: '600', textAlign: 'right' },
  tdTime: { fontSize: 9, color: Colors.textMuted, textAlign: 'right' },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginBottom: 2 },
  tableFooter: {
    fontSize: FontSize.xs, color: Colors.textMuted,
    textAlign: 'center', paddingVertical: Spacing.md,
  },
  emptyBox: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { fontSize: FontSize.base, color: Colors.textMuted, marginTop: Spacing.sm },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: Colors.white, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl,
    maxHeight: '92%', padding: Spacing.md,
  },
  modalHeader: {
    flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: Spacing.md, paddingBottom: Spacing.md, borderBottomWidth: 2, borderBottomColor: Colors.black,
  },
  modalTitle: { fontSize: FontSize.lg, fontWeight: '800', color: Colors.black },
  modalBadgeRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.sm },
  modalStatusBadge: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 4,
    borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 4,
  },
  modalStatusText: { fontSize: FontSize.sm, fontWeight: '700' },
  modalCode: { fontSize: FontSize.xs, color: Colors.textMuted, fontWeight: '600' },
  noteLabel: {
    fontSize: FontSize.base, fontWeight: '700', color: Colors.black,
    textAlign: 'right', marginTop: Spacing.md, marginBottom: 6,
  },
  noteInput: {
    borderWidth: 1.5, borderColor: Colors.black, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, paddingVertical: 10, fontSize: FontSize.base,
    color: Colors.black, minHeight: 80, marginBottom: Spacing.md,
  },
  statusBtns: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: Spacing.sm },
  statusBtn: {
    flex: 1, minWidth: '45%', alignItems: 'center', paddingVertical: 12,
    borderRadius: Radius.md, borderWidth: 2,
  },
  statusBtnText: { fontSize: FontSize.sm, fontWeight: '700' },
});
