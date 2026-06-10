/*
 * YemenChat - AI Builder Agent Chat Screen
 * Powered by OnSpace AI (Gemini 3 Flash)
 * Saves conversations + generated projects to database
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { getSupabaseClient } from '@/template';
import { useAuth } from '@/template';
import { Colors, Spacing, FontSize, Radius, Shadow } from '@/constants/theme';
import { FunctionsHttpError } from '@supabase/supabase-js';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isProject?: boolean;
  createdAt: Date;
}

interface SavedProject {
  id: string;
  title: string;
  project_type: string;
  status: string;
  created_at: string;
}

const QUICK_QUESTIONS = [
  '🚀 ابني تطبيق متجر إلكتروني',
  '💻 اصنع موقع لمطعم',
  '📱 انشئ تطبيق إدارة مهام',
  '🤖 ما هي خدمات يمن شات؟',
  '💳 كيف أحوّل الأموال؟',
  '📞 كيف أتواصل مع المطور؟',
];

export default function ChatScreen() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: 'مرحباً! أنا وكيل بناء التطبيقات الذكي لمنصة يمن شات 🤖\n\n**أستطيع:**\n• بناء تطبيقات موبايل كاملة مع الكود\n• إنشاء مواقع ومنصات ويب\n• تصميم قواعد البيانات\n• الإجابة على أسئلة الخدمات\n\nجرّب: "ابني تطبيق توصيل طلبات" وشاهد ماذا يحدث! 🚀',
      createdAt: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);
  const [showProjects, setShowProjects] = useState(false);
  const [sessionId] = useState(`session-${Date.now()}`);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (messages.length > 1) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages]);

  useEffect(() => {
    if (user) loadSavedProjects();
  }, [user]);

  const loadSavedProjects = async () => {
    if (!user) return;
    const client = getSupabaseClient();
    const { data } = await client
      .from('ai_projects')
      .select('id, title, project_type, status, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10);
    if (data) setSavedProjects(data);
  };

  const saveProjectToDb = async (title: string, description: string, aiResponse: string, projectType: string) => {
    if (!user) return;
    const client = getSupabaseClient();
    await client.from('ai_projects').insert({
      user_id: user.id,
      session_id: sessionId,
      title,
      description,
      project_type: projectType,
      ai_response: aiResponse,
      status: 'draft',
    });
    await loadSavedProjects();
  };

  const sendMessage = useCallback(async (text?: string) => {
    const messageText = text || input.trim();
    if (!messageText || loading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageText,
      createdAt: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const historyMessages = messages
        .filter((m) => m.id !== 'welcome')
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.content }));

      historyMessages.push({ role: 'user', content: messageText });

      const client = getSupabaseClient();
      const { data, error } = await client.functions.invoke('yemenchat-ai', {
        body: { messages: historyMessages, stream: false },
      });

      if (error) {
        let errMsg = error.message;
        if (error instanceof FunctionsHttpError) {
          try {
            const statusCode = error.context?.status ?? 500;
            const textContent = await error.context?.text();
            errMsg = `[Code: ${statusCode}] ${textContent || error.message}`;
          } catch (_) {}
        }
        throw new Error(errMsg);
      }

      const reply = data?.choices?.[0]?.message?.content ||
        'عذراً، لم أتمكن من الرد الآن. يرجى المحاولة لاحقاً.';
      const isProjectBuild = data?.meta?.isProjectBuild === true;

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: reply,
        isProject: isProjectBuild,
        createdAt: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      // Save to DB if user logged in
      if (user) {
        await client.from('chat_messages').insert([
          { user_id: user.id, session_id: sessionId, role: 'user', content: messageText },
          { user_id: user.id, session_id: sessionId, role: 'assistant', content: reply },
        ]);

        // Auto-save generated projects
        if (isProjectBuild) {
          const titleMatch = reply.match(/مشروع:\s*([^\n*]+)/);
          const title = titleMatch ? titleMatch[1].trim() : messageText.slice(0, 50);
          await saveProjectToDb(title, messageText, reply, 'app');
        }
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 2).toString(),
          role: 'assistant',
          content: 'عذراً، حدث خطأ في الاتصال. يرجى التحقق من الإنترنت والمحاولة مرة أخرى.\n\nأو تواصل مع المطور مباشرة على واتساب: +967783701365',
          createdAt: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [input, messages, loading, user, sessionId]);

  const clearChat = () => {
    setMessages([{
      id: 'welcome',
      role: 'assistant',
      content: 'محادثة جديدة! كيف يمكنني مساعدتك؟ 🤖',
      createdAt: new Date(),
    }]);
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isUser = item.role === 'user';
    return (
      <View style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowAI]}>
        {!isUser && (
          <View style={styles.aiAvatar}>
            <Image
              source={require('@/assets/images/yemenchat-logo.png')}
              style={styles.aiAvatarImg}
              contentFit="contain"
            />
          </View>
        )}
        <View style={[
          styles.bubble,
          isUser ? styles.bubbleUser : styles.bubbleAI,
          item.isProject ? styles.bubbleProject : null,
        ]}>
          {item.isProject ? (
            <View style={styles.projectBadge}>
              <MaterialIcons name="rocket-launch" size={12} color={Colors.white} />
              <Text style={styles.projectBadgeText}>مشروع مُنشأ بالذكاء الاصطناعي</Text>
            </View>
          ) : null}
          <Text style={[
            styles.bubbleText,
            isUser ? styles.bubbleTextUser : styles.bubbleTextAI,
          ]}>
            {item.content}
          </Text>
          <Text style={[styles.bubbleTime, isUser && { color: 'rgba(255,255,255,0.6)' }]}>
            {item.createdAt.toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={clearChat} style={styles.headerBtn}>
            <MaterialIcons name="refresh" size={22} color={Colors.black} />
          </TouchableOpacity>
          {user ? (
            <TouchableOpacity
              onPress={() => setShowProjects(!showProjects)}
              style={[styles.headerBtn, showProjects && styles.headerBtnActive]}
            >
              <MaterialIcons name="folder" size={22} color={showProjects ? Colors.white : Colors.black} />
              {savedProjects.length > 0 ? (
                <View style={styles.projectsBadge}>
                  <Text style={styles.projectsBadgeText}>{savedProjects.length}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          ) : null}
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>وكيل البناء الذكي</Text>
          <View style={styles.onlineBadge}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>Gemini 3 Flash</Text>
          </View>
        </View>
        <View style={styles.headerLogo}>
          <Image
            source={require('@/assets/images/yemenchat-logo.png')}
            style={{ width: 36, height: 36 }}
            contentFit="contain"
          />
        </View>
      </View>

      {/* Saved Projects Panel */}
      {showProjects && savedProjects.length > 0 ? (
        <View style={styles.projectsPanel}>
          <Text style={styles.projectsPanelTitle}>مشاريعي المحفوظة ({savedProjects.length})</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
            {savedProjects.map((p) => (
              <TouchableOpacity
                key={p.id}
                style={styles.projectChip}
                onPress={() => {
                  setShowProjects(false);
                  sendMessage(`أرني تفاصيل مشروع: ${p.title}`);
                }}
              >
                <MaterialIcons name="rocket-launch" size={14} color={Colors.accent} />
                <Text style={styles.projectChipText} numberOfLines={1}>{p.title}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      ) : null}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={0}
      >
        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.msgList}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            loading ? (
              <View style={styles.typingRow}>
                <View style={styles.aiAvatar}>
                  <Image source={require('@/assets/images/yemenchat-logo.png')} style={styles.aiAvatarImg} contentFit="contain" />
                </View>
                <View style={styles.typingBubble}>
                  <ActivityIndicator size="small" color={Colors.textMuted} />
                  <Text style={styles.typingText}>يعمل الوكيل الذكي...</Text>
                </View>
              </View>
            ) : null
          }
        />

        {/* Quick Questions */}
        {messages.length <= 1 ? (
          <View style={styles.quickWrap}>
            <Text style={styles.quickLabel}>جرّب هذه الأوامر:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
              {QUICK_QUESTIONS.map((q) => (
                <TouchableOpacity key={q} style={styles.quickChip} onPress={() => sendMessage(q)} activeOpacity={0.75}>
                  <Text style={styles.quickChipText}>{q}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* Input */}
        <View style={styles.inputBar}>
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
            onPress={() => sendMessage()}
            disabled={!input.trim() || loading}
            activeOpacity={0.8}
          >
            <MaterialIcons name="send" size={22} color={Colors.white} />
          </TouchableOpacity>
          <TextInput
            style={styles.textInput}
            value={input}
            onChangeText={setInput}
            placeholder="اطلب بناء تطبيق أو اسأل عن الخدمات..."
            placeholderTextColor={Colors.textMuted}
            multiline
            maxLength={1000}
            textAlign="right"
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: Colors.black,
    backgroundColor: Colors.white,
    gap: Spacing.sm,
  },
  headerLogo: {
    width: 44, height: 44, borderRadius: Radius.md,
    borderWidth: 1.5, borderColor: Colors.black,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  headerInfo: { flex: 1 },
  headerTitle: { fontSize: FontSize.base, fontWeight: '800', color: Colors.black, textAlign: 'right' },
  onlineBadge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4 },
  onlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#10B981' },
  onlineText: { fontSize: FontSize.xs, color: '#10B981', fontWeight: '600' },
  headerActions: { flexDirection: 'row', gap: 6 },
  headerBtn: {
    width: 40, height: 40, borderRadius: Radius.md,
    borderWidth: 1.5, borderColor: Colors.border,
    alignItems: 'center', justifyContent: 'center',
    position: 'relative',
  },
  headerBtnActive: { backgroundColor: Colors.black, borderColor: Colors.black },
  projectsBadge: {
    position: 'absolute', top: -4, right: -4,
    backgroundColor: Colors.accent, borderRadius: 8,
    minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3,
  },
  projectsBadgeText: { fontSize: 9, color: Colors.white, fontWeight: '700' },
  projectsPanel: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    padding: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  projectsPanelTitle: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.black, textAlign: 'right', marginBottom: 6 },
  projectChip: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 4,
    backgroundColor: Colors.white, borderRadius: Radius.full,
    borderWidth: 1.5, borderColor: Colors.accent,
    paddingHorizontal: 12, paddingVertical: 6, maxWidth: 180,
  },
  projectChipText: { fontSize: FontSize.xs, color: Colors.accent, fontWeight: '600' },
  msgList: { padding: Spacing.md, paddingBottom: Spacing.sm },
  msgRow: { marginBottom: Spacing.sm, flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  msgRowUser: { flexDirection: 'row' },
  msgRowAI: { flexDirection: 'row-reverse' },
  aiAvatar: {
    width: 32, height: 32, borderRadius: 16,
    borderWidth: 1.5, borderColor: Colors.black, overflow: 'hidden', flexShrink: 0,
  },
  aiAvatarImg: { width: 32, height: 32 },
  bubble: {
    maxWidth: '82%', borderRadius: Radius.lg,
    padding: Spacing.sm, paddingHorizontal: 14,
  },
  bubbleUser: { backgroundColor: Colors.black, borderBottomRightRadius: 4 },
  bubbleAI: {
    backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.black,
    borderBottomLeftRadius: 4, ...Shadow.card,
  },
  bubbleProject: { borderColor: Colors.accent, borderWidth: 2, backgroundColor: '#F0FFF4' },
  projectBadge: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 4,
    backgroundColor: Colors.accent, borderRadius: Radius.full,
    paddingHorizontal: 8, paddingVertical: 3, marginBottom: 8, alignSelf: 'flex-end',
  },
  projectBadgeText: { fontSize: 9, color: Colors.white, fontWeight: '700' },
  bubbleText: { fontSize: FontSize.sm, lineHeight: 22, textAlign: 'right' },
  bubbleTextUser: { color: Colors.white },
  bubbleTextAI: { color: Colors.black },
  bubbleTime: { fontSize: 10, color: Colors.textMuted, textAlign: 'left', marginTop: 4 },
  typingRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, marginBottom: Spacing.sm },
  typingBubble: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 6,
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.border, padding: Spacing.sm, paddingHorizontal: 14,
  },
  typingText: { fontSize: FontSize.sm, color: Colors.textMuted },
  quickWrap: { paddingHorizontal: Spacing.md, paddingBottom: Spacing.sm },
  quickLabel: { fontSize: FontSize.xs, color: Colors.textMuted, textAlign: 'right', marginBottom: 6 },
  quickChip: {
    backgroundColor: Colors.surface, borderRadius: Radius.full,
    borderWidth: 1.5, borderColor: Colors.black,
    paddingHorizontal: 12, paddingVertical: 7,
  },
  quickChipText: { fontSize: FontSize.sm, color: Colors.black, fontWeight: '600' },
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end',
    padding: Spacing.sm, borderTopWidth: 1.5, borderTopColor: Colors.black,
    backgroundColor: Colors.white, gap: Spacing.sm,
  },
  textInput: {
    flex: 1, borderWidth: 1.5, borderColor: Colors.black, borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md, paddingVertical: 10,
    fontSize: FontSize.base, color: Colors.black, maxHeight: 100, backgroundColor: Colors.white,
  },
  sendBtn: {
    width: 46, height: 46, borderRadius: Radius.md,
    backgroundColor: Colors.black, alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  sendBtnDisabled: { backgroundColor: '#999' },
});
