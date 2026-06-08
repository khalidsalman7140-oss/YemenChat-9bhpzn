/*
 * YemenChat - Services Screen
 * Powered by OnSpace.AI | Developer: Khalid Salman
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors, Spacing, FontSize, Radius, Shadow } from '@/constants/theme';
import { SERVICES } from '@/constants/config';

const CATEGORIES = ['الكل', 'مالي', 'تقني', 'خدمات', 'تجاري', 'تصميم', 'تسويق', 'دعم'];

export default function ServicesScreen() {
  const router = useRouter();
  const [selectedCat, setSelectedCat] = useState('الكل');

  const filtered =
    selectedCat === 'الكل'
      ? SERVICES
      : SERVICES.filter((s) => s.category === selectedCat);

  const renderService = useCallback(
    ({ item }: { item: (typeof SERVICES)[0] }) => (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.75}
        onPress={() => router.push('/(tabs)/request')}
      >
        <View style={styles.cardLeft}>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryBadgeText}>{item.category}</Text>
          </View>
          <MaterialIcons name="arrow-back" size={22} color={Colors.black} />
        </View>
        <View style={styles.cardRight}>
          <View style={styles.cardTop}>
            <Text style={styles.cardIcon}>{item.icon}</Text>
            <Text style={styles.cardTitle}>{item.title}</Text>
          </View>
          <Text style={styles.cardDesc}>{item.description}</Text>
          <Text style={styles.orderText}>اضغط لتقديم طلب ←</Text>
        </View>
      </TouchableOpacity>
    ),
    [router]
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>خدماتنا</Text>
        <Text style={styles.headerSub}>
          {SERVICES.length} خدمة متكاملة لليمنيين
        </Text>
      </View>

      {/* Category Filter */}
      <View style={styles.filterWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterContent}
        >
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCat === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.filterBtn, isSelected && styles.filterBtnActive]}
                onPress={() => setSelectedCat(cat)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.filterText,
                    isSelected && styles.filterTextActive,
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Services List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderService}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListFooterComponent={
          <View style={styles.footer}>
            <MaterialIcons name="info-outline" size={16} color={Colors.textMuted} />
            <Text style={styles.footerText}>
              لم تجد خدمتك؟ تواصل معنا مباشرة
            </Text>
          </View>
        }
      />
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

  // Filter
  filterWrap: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.white,
  },
  filterContent: {
    flexDirection: 'row-reverse',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.xs,
  },
  filterBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.black,
    backgroundColor: Colors.white,
  },
  filterBtnActive: {
    backgroundColor: Colors.black,
  },
  filterText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.black,
  },
  filterTextActive: {
    color: Colors.white,
  },

  // List
  listContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  separator: {
    height: Spacing.sm,
  },

  // Card
  card: {
    flexDirection: 'row-reverse',
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.black,
    padding: Spacing.md,
    alignItems: 'center',
    gap: Spacing.sm,
    ...Shadow.card,
  },
  cardRight: {
    flex: 1,
  },
  cardLeft: {
    alignItems: 'center',
    gap: Spacing.sm,
    flexShrink: 0,
  },
  categoryBadge: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  categoryBadgeText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  cardTop: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  cardIcon: {
    fontSize: 22,
  },
  cardTitle: {
    fontSize: FontSize.base,
    fontWeight: '700',
    color: Colors.black,
    textAlign: 'right',
    flex: 1,
  },
  cardDesc: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'right',
    lineHeight: 20,
    marginBottom: 6,
  },
  orderText: {
    fontSize: FontSize.sm,
    color: Colors.accent,
    fontWeight: '600',
    textAlign: 'right',
  },

  // Footer
  footer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  footerText: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
});
