/*
 * YemenChat - AI Website & App Builder Agent Chat
 * Powered by OnSpace AI (Gemini 3 Flash)
 * Features: Website generation, image analysis, file download, GitHub push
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
  Modal,
  Share,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getSupabaseClient, useAuth, useAlert } from '@/template';
import { Colors, Spacing, FontSize, Radius, Shadow } from '@/constants/theme';
import { FunctionsHttpError } from '@supabase/supabase-js';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isProject?: boolean;
  isWebsite?: boolean;
  htmlCode?: string;
  cssCode?: string;
  jsCode?: string;
  imageUri?: string;
  createdAt: Date;
}

interface SavedProject {
  id: string;
  title: string;
  project_type: string;
  status: string;
  ai_response: string;
  created_at: string;
}

const QUICK_QUESTIONS = [
  '🌐 ابني موقع متجر إلكتروني',
  '🚀 ابني تطبيق موبايل',
  '💼 اصنع موقع شركة احترافي',
  '🎨 صمم موقع مطعم بالعربي',
  '📱 انشئ لاندنج بيج جميل',
  '🤖 ما هي خدمات يمن شات؟',
];

// Extract code blocks from AI response
function extractCodeBlocks(content: string) {
  const htmlMatch = content.match(/```html\n([\s\S]*?)```/i);
  const cssMatch = content.match(/```css\n([\s\S]*?)```/i);
  const jsMatch = content.match(/```(?:javascript|js)\n([\s\S]*?)```/i);
  return {
    html: htmlMatch ? htmlMatch[1].trim() : '',
    css: cssMatch ? cssMatch[1].trim() : '',
    js: jsMatch ? jsMatch[1].trim() : '',
  };
}

// Convert image URI to base64
async function imageUriToBase64(uri: string): Promise<string> {
  try {
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return base64;
  } catch {
    return '';
  }
}

export default function ChatScreen() {
  const { user } = useAuth();
  const { showAlert } = useAlert();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: 'مرحباً! أنا وكيل البناء الذكي 🤖\n\n**أستطيع:**\n• بناء مواقع كاملة (HTML/CSS/JS) بضغطة زر\n• تحليل الصور وتصميم مواقع منها\n• بناء تطبيقات موبايل بالكود الكامل\n• تنزيل الملفات مرتبة للهاتف\n• رفع الكود على GitHub\n• دعم اللغة العربية الكامل\n\nجرّب: "ابني موقع متجر إلكتروني" أو أرسل صورة لتصميم! 🚀',
      createdAt: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);
  const [showProjects, setShowProjects] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [selectedProjectForDownload, setSelectedProjectForDownload] = useState<Message | null>(null);
  const [sessionId] = useState(`session-${Date.now()}`);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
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
      .select('id, title, project_type, status, ai_response, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20);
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

  // Pick image from gallery
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showAlert('تنبيه', 'يرجى السماح بالوصول إلى معرض الصور');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      base64: false,
    });
    if (!result.canceled && result.assets[0]) {
      setSelectedImage(result.assets[0].uri);
    }
  };

  // Download files to device
  const downloadProjectFiles = async (msg: Message) => {
    if (!msg.htmlCode && !msg.cssCode && !msg.jsCode) {
      showAlert('تنبيه', 'لا توجد ملفات للتحميل في هذا الرد');
      return;
    }

    try {
      const timestamp = Date.now();
      const projectDir = `${FileSystem.documentDirectory}YemenChat_Project_${timestamp}/`;
      await FileSystem.makeDirectoryAsync(projectDir, { intermediates: true });

      const files: string[] = [];

      if (msg.htmlCode) {
        const htmlPath = `${projectDir}index.html`;
        await FileSystem.writeAsStringAsync(htmlPath, msg.htmlCode);
        files.push('index.html');
      }

      if (msg.cssCode) {
        const cssPath = `${projectDir}style.css`;
        await FileSystem.writeAsStringAsync(cssPath, msg.cssCode);
        files.push('style.css');
      }

      if (msg.jsCode) {
        const jsPath = `${projectDir}script.js`;
        await FileSystem.writeAsStringAsync(jsPath, msg.jsCode);
        files.push('script.js');
      }

      // Create README
      const readmePath = `${projectDir}README.txt`;
      await FileSystem.writeAsStringAsync(readmePath,
        `مشروع يمن شات - YemenChat Project\n=====================================\n\nالملفات:\n${files.map(f => '- ' + f).join('\n')}\n\nتم الإنشاء بواسطة: وكيل يمن شات الذكي\nالمطور: خالد سلمان\nواتساب: +967783701365\n\nلفتح الموقع: افتح ملف index.html في أي متصفح`
      );

      // Share the main HTML file
      const mainFile = msg.htmlCode ? `${projectDir}index.html` : `${projectDir}style.css`;
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(mainFile, {
          mimeType: 'text/html',
          dialogTitle: 'تحميل ملفات المشروع',
        });
      } else {
        showAlert('تم الحفظ', `تم حفظ الملفات في:\n${projectDir}`);
      }
    } catch (err: any) {
      showAlert('خطأ', 'فشل تحميل الملفات: ' + (err.message || ''));
    }
  };

  // Share to GitHub (open GitHub web interface)
  const pushToGitHub = async (msg: Message) => {
    if (!msg.htmlCode) {
      showAlert('تنبيه', 'لا يوجد كود HTML للرفع');
      return;
    }
    // Open GitHub gist creation with code
    const encoded = encodeURIComponent(msg.htmlCode.slice(0, 2000));
    Linking.openURL(`https://github.com/new`);
    showAlert(
      'رفع على GitHub',
      'سيتم فتح GitHub. أنشئ مستودعاً جديداً وأضف ملفاتك المحملة إليه.\n\nللرفع التلقائي: تواصل مع المطور خالد سلمان عبر واتساب.',
      [
        { text: 'واتساب', onPress: () => Linking.openURL('https://wa.me/967783701365?text=أريد رفع مشروعي على GitHub') },
        { text: 'حسناً', style: 'cancel' },
      ]
    );
  };

  const sendMessage = useCallback(async (text?: string) => {
    const messageText = text || input.trim();
    if (!messageText && !selectedImage) return;
    if (loading) return;

    let imageBase64 = '';
    let imageUri = selectedImage || undefined;

    if (selectedImage) {
      imageBase64 = await imageUriToBase64(selectedImage);
      setSelectedImage(null);
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageText || (selectedImage ? '🖼️ صورة لتحليلها وبناء موقع منها' : ''),
      imageUri,
      createdAt: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const historyMessages = messages
        .filter((m) => m.id !== 'welcome')
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      // Build request with optional image
      const userContent: any[] = [];
      if (messageText) userContent.push({ type: 'text', text: messageText || 'حلل هذه الصورة وابنِ موقعاً مشابهاً لها' });
      if (imageBase64) {
        userContent.push({
          type: 'image_url',
          image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
        });
      }

      const finalMessages = [
        ...historyMessages,
        imageBase64
          ? { role: 'user', content: userContent }
          : { role: 'user', content: messageText },
      ];

      const client = getSupabaseClient();
      const { data, error } = await client.functions.invoke('yemenchat-ai', {
        body: { messages: finalMessages, stream: false, hasImage: !!imageBase64 },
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
      const isWebsite = data?.meta?.isWebsite === true;
      const isProjectBuild = data?.meta?.isProjectBuild === true;

      // Extract code blocks
      const { html, css, js } = extractCodeBlocks(reply);

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: reply,
        isProject: isProjectBuild || isWebsite,
        isWebsite,
        htmlCode: html || undefined,
        cssCode: css || undefined,
        jsCode: js || undefined,
        createdAt: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      if (user) {
        await client.from('chat_messages').insert([
          { user_id: user.id, session_id: sessionId, role: 'user', content: messageText || '[صورة]' },
          { user_id: user.id, session_id: sessionId, role: 'assistant', content: reply },
        ]);

        if (isProjectBuild || isWebsite) {
          const titleMatch = reply.match(/مشروع:\s*([^\n*]+)/);
          const title = titleMatch ? titleMatch[1].trim() : (messageText || 'موقع جديد').slice(0, 50);
          await saveProjectToDb(title, messageText || '[صورة]', reply, isWebsite ? 'website' : 'app');
        }
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 2).toString(),
          role: 'assistant',
          content: 'عذراً، حدث خطأ في الاتصال. تواصل مع المطور: +967783701365',
          createdAt: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [input, messages, loading, user, sessionId, selectedImage]);

  const clearChat = () => {
    setMessages([{
      id: 'welcome',
      role: 'assistant',
      content: 'محادثة جديدة! كيف يمكنني مساعدتك؟ اطلب بناء أي موقع أو تطبيق 🤖',
      createdAt: new Date(),
    }]);
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isUser = item.role === 'user';
    const hasFiles = item.htmlCode || item.cssCode || item.jsCode;

    return (
      <View style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowAI]}>
        {!isUser && (
          <View style={styles.aiAvatar}>
            <Image source={require('@/assets/images/yemenchat-logo.png')} style={styles.aiAvatarImg} contentFit="contain" />
          </View>
        )}
        <View style={[
          styles.bubble,
          isUser ? styles.bubbleUser : styles.bubbleAI,
          item.isWebsite ? styles.bubbleWebsite : null,
          item.isProject && !item.isWebsite ? styles.bubbleProject : null,
        ]}>
          {/* User image preview */}
          {item.imageUri ? (
            <Image
              source={{ uri: item.imageUri }}
              style={styles.msgImage}
              contentFit="cover"
            />
          ) : null}

          {/* Website badge */}
          {item.isWebsite ? (
            <View style={styles.websiteBadge}>
              <MaterialIcons name="language" size={12} color={Colors.white} />
              <Text style={styles.websiteBadgeText}>موقع إلكتروني مُنشأ بالذكاء الاصطناعي</Text>
            </View>
          ) : item.isProject ? (
            <View style={styles.projectBadge}>
              <MaterialIcons name="rocket-launch" size={12} color={Colors.white} />
              <Text style={styles.projectBadgeText}>مشروع مُنشأ بالذكاء الاصطناعي</Text>
            </View>
          ) : null}

          <Text style={[styles.bubbleText, isUser ? styles.bubbleTextUser : styles.bubbleTextAI]}>
            {item.content}
          </Text>

          {/* File info */}
          {hasFiles ? (
            <View style={styles.filesBadgeRow}>
              {item.htmlCode ? <View style={styles.fileBadge}><Text style={styles.fileBadgeText}>HTML</Text></View> : null}
              {item.cssCode ? <View style={[styles.fileBadge, { backgroundColor: '#2563EB' }]}><Text style={styles.fileBadgeText}>CSS</Text></View> : null}
              {item.jsCode ? <View style={[styles.fileBadge, { backgroundColor: '#D97706' }]}><Text style={styles.fileBadgeText}>JS</Text></View> : null}
            </View>
          ) : null}

          {/* Action buttons for website/project messages */}
          {hasFiles ? (
            <View style={styles.msgActions}>
              <TouchableOpacity
                style={styles.msgActionBtn}
                onPress={() => downloadProjectFiles(item)}
                activeOpacity={0.8}
              >
                <MaterialIcons name="file-download" size={16} color={Colors.black} />
                <Text style={styles.msgActionText}>تحميل الملفات</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.msgActionBtn, { borderColor: '#24292f', backgroundColor: '#24292f' }]}
                onPress={() => pushToGitHub(item)}
                activeOpacity={0.8}
              >
                <MaterialIcons name="code" size={16} color={Colors.white} />
                <Text style={[styles.msgActionText, { color: Colors.white }]}>GitHub</Text>
              </TouchableOpacity>
            </View>
          ) : null}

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
            <Text style={styles.onlineText}>Gemini 3 Flash • مواقع + تطبيقات</Text>
          </View>
        </View>
        <View style={styles.headerLogo}>
          <Image source={require('@/assets/images/yemenchat-logo.png')} style={{ width: 36, height: 36 }} contentFit="contain" />
        </View>
      </View>

      {/* My Projects Panel */}
      {showProjects ? (
        <View style={styles.projectsPanel}>
          <View style={styles.projectsPanelHeader}>
            <TouchableOpacity onPress={() => setShowProjects(false)}>
              <MaterialIcons name="close" size={20} color={Colors.black} />
            </TouchableOpacity>
            <Text style={styles.projectsPanelTitle}>مشاريعي ({savedProjects.length})</Text>
          </View>
          {savedProjects.length === 0 ? (
            <Text style={styles.noProjectsText}>لا توجد مشاريع بعد. اطلب بناء موقع أو تطبيق!</Text>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 240 }}>
              {savedProjects.map((p) => {
                const { html, css, js } = extractCodeBlocks(p.ai_response || '');
                const hasCode = !!html || !!css || !!js;
                return (
                  <View key={p.id} style={styles.projectItem}>
                    <View style={styles.projectItemInfo}>
                      <View style={styles.projectItemTop}>
                        <View style={[styles.projectTypeBadge, { backgroundColor: p.project_type === 'website' ? '#2563EB' : Colors.accent }]}>
                          <MaterialIcons
                            name={p.project_type === 'website' ? 'language' : 'smartphone'}
                            size={10}
                            color={Colors.white}
                          />
                          <Text style={styles.projectTypeBadgeText}>
                            {p.project_type === 'website' ? 'موقع' : 'تطبيق'}
                          </Text>
                        </View>
                        <Text style={styles.projectDate}>
                          {new Date(p.created_at).toLocaleDateString('ar', { month: 'short', day: 'numeric' })}
                        </Text>
                      </View>
                      <Text style={styles.projectTitle} numberOfLines={1}>{p.title}</Text>
                    </View>
                    <View style={styles.projectItemActions}>
                      <TouchableOpacity
                        style={styles.projectActionBtn}
                        onPress={() => {
                          setShowProjects(false);
                          sendMessage(`أرني تفاصيل مشروع: ${p.title}`);
                        }}
                      >
                        <MaterialIcons name="visibility" size={18} color={Colors.black} />
                      </TouchableOpacity>
                      {hasCode ? (
                        <TouchableOpacity
                          style={[styles.projectActionBtn, { backgroundColor: Colors.black, borderColor: Colors.black }]}
                          onPress={() => {
                            const fakeMsg: Message = {
                              id: p.id,
                              role: 'assistant',
                              content: p.ai_response,
                              htmlCode: html || undefined,
                              cssCode: css || undefined,
                              jsCode: js || undefined,
                              createdAt: new Date(p.created_at),
                              isWebsite: p.project_type === 'website',
                            };
                            setShowProjects(false);
                            downloadProjectFiles(fakeMsg);
                          }}
                        >
                          <MaterialIcons name="file-download" size={18} color={Colors.white} />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )}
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
                  <Text style={styles.typingText}>الوكيل يبني المشروع...</Text>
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

        {/* Selected image preview */}
        {selectedImage ? (
          <View style={styles.imagePreviewBar}>
            <TouchableOpacity onPress={() => setSelectedImage(null)} style={styles.removeImageBtn}>
              <MaterialIcons name="close" size={18} color={Colors.white} />
            </TouchableOpacity>
            <Image source={{ uri: selectedImage }} style={styles.imagePreviewThumb} contentFit="cover" />
            <Text style={styles.imagePreviewText}>صورة جاهزة للإرسال — اكتب طلبك أو اضغط إرسال</Text>
          </View>
        ) : null}

        {/* Input Bar */}
        <View style={styles.inputBar}>
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() && !selectedImage || loading) && styles.sendBtnDisabled]}
            onPress={() => sendMessage()}
            disabled={(!input.trim() && !selectedImage) || loading}
            activeOpacity={0.8}
          >
            <MaterialIcons name="send" size={22} color={Colors.white} />
          </TouchableOpacity>
          <TextInput
            style={styles.textInput}
            value={input}
            onChangeText={setInput}
            placeholder="اطلب بناء موقع، تطبيق، أو أرسل صورة..."
            placeholderTextColor={Colors.textMuted}
            multiline
            maxLength={2000}
            textAlign="right"
          />
          <TouchableOpacity style={styles.imageBtn} onPress={pickImage} activeOpacity={0.8}>
            <MaterialIcons name="add-photo-alternate" size={24} color={Colors.black} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row-reverse', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: 12,
    borderBottomWidth: 2, borderBottomColor: Colors.black,
    backgroundColor: Colors.white, gap: Spacing.sm,
  },
  headerLogo: {
    width: 44, height: 44, borderRadius: Radius.md, borderWidth: 1.5,
    borderColor: Colors.black, alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  headerInfo: { flex: 1 },
  headerTitle: { fontSize: FontSize.base, fontWeight: '800', color: Colors.black, textAlign: 'right' },
  onlineBadge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4 },
  onlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#10B981' },
  onlineText: { fontSize: 10, color: '#10B981', fontWeight: '600' },
  headerActions: { flexDirection: 'row', gap: 6 },
  headerBtn: {
    width: 40, height: 40, borderRadius: Radius.md, borderWidth: 1.5,
    borderColor: Colors.border, alignItems: 'center', justifyContent: 'center', position: 'relative',
  },
  headerBtnActive: { backgroundColor: Colors.black, borderColor: Colors.black },
  projectsBadge: {
    position: 'absolute', top: -4, right: -4, backgroundColor: Colors.accent,
    borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3,
  },
  projectsBadgeText: { fontSize: 9, color: Colors.white, fontWeight: '700' },
  // My Projects Panel
  projectsPanel: {
    backgroundColor: Colors.white, borderBottomWidth: 2, borderBottomColor: Colors.black,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
  },
  projectsPanelHeader: {
    flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8,
  },
  projectsPanelTitle: { fontSize: FontSize.base, fontWeight: '800', color: Colors.black },
  noProjectsText: { fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'center', paddingVertical: 12 },
  projectItem: {
    flexDirection: 'row-reverse', alignItems: 'center', paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: Colors.border, gap: Spacing.sm,
  },
  projectItemInfo: { flex: 1 },
  projectItemTop: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, marginBottom: 4 },
  projectTypeBadge: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 3,
    borderRadius: Radius.full, paddingHorizontal: 6, paddingVertical: 2,
  },
  projectTypeBadgeText: { fontSize: 9, color: Colors.white, fontWeight: '700' },
  projectDate: { fontSize: 10, color: Colors.textMuted },
  projectTitle: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.black, textAlign: 'right' },
  projectItemActions: { flexDirection: 'row', gap: 6 },
  projectActionBtn: {
    width: 34, height: 34, borderRadius: Radius.sm, borderWidth: 1.5,
    borderColor: Colors.black, alignItems: 'center', justifyContent: 'center',
  },
  // Messages
  msgList: { padding: Spacing.md, paddingBottom: Spacing.sm },
  msgRow: { marginBottom: Spacing.sm, flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  msgRowUser: { flexDirection: 'row' },
  msgRowAI: { flexDirection: 'row-reverse' },
  aiAvatar: {
    width: 32, height: 32, borderRadius: 16, borderWidth: 1.5,
    borderColor: Colors.black, overflow: 'hidden', flexShrink: 0,
  },
  aiAvatarImg: { width: 32, height: 32 },
  bubble: { maxWidth: '88%', borderRadius: Radius.lg, padding: Spacing.sm, paddingHorizontal: 14 },
  bubbleUser: { backgroundColor: Colors.black, borderBottomRightRadius: 4 },
  bubbleAI: {
    backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.black,
    borderBottomLeftRadius: 4, ...Shadow.card,
  },
  bubbleProject: { borderColor: Colors.accent, borderWidth: 2, backgroundColor: '#F0FFF4' },
  bubbleWebsite: { borderColor: '#2563EB', borderWidth: 2, backgroundColor: '#EFF6FF' },
  msgImage: { width: '100%', height: 180, borderRadius: Radius.md, marginBottom: 8 },
  websiteBadge: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 4,
    backgroundColor: '#2563EB', borderRadius: Radius.full,
    paddingHorizontal: 8, paddingVertical: 3, marginBottom: 8, alignSelf: 'flex-end',
  },
  websiteBadgeText: { fontSize: 9, color: Colors.white, fontWeight: '700' },
  projectBadge: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 4,
    backgroundColor: Colors.accent, borderRadius: Radius.full,
    paddingHorizontal: 8, paddingVertical: 3, marginBottom: 8, alignSelf: 'flex-end',
  },
  projectBadgeText: { fontSize: 9, color: Colors.white, fontWeight: '700' },
  bubbleText: { fontSize: FontSize.sm, lineHeight: 22, textAlign: 'right' },
  bubbleTextUser: { color: Colors.white },
  bubbleTextAI: { color: Colors.black },
  filesBadgeRow: {
    flexDirection: 'row-reverse', gap: 4, marginTop: 8, flexWrap: 'wrap',
  },
  fileBadge: {
    backgroundColor: '#16A34A', borderRadius: 4,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  fileBadgeText: { fontSize: 9, color: Colors.white, fontWeight: '800', letterSpacing: 0.5 },
  msgActions: { flexDirection: 'row-reverse', gap: 8, marginTop: 10 },
  msgActionBtn: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 4,
    borderWidth: 1.5, borderColor: Colors.black, borderRadius: Radius.sm,
    paddingHorizontal: 10, paddingVertical: 6, backgroundColor: Colors.white,
  },
  msgActionText: { fontSize: 11, fontWeight: '700', color: Colors.black },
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
    borderWidth: 1.5, borderColor: Colors.black, paddingHorizontal: 12, paddingVertical: 7,
  },
  quickChipText: { fontSize: FontSize.sm, color: Colors.black, fontWeight: '600' },
  imagePreviewBar: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 8,
    paddingHorizontal: Spacing.md, paddingVertical: 8,
    backgroundColor: '#1e40af', borderTopWidth: 1, borderTopColor: '#1d4ed8',
  },
  removeImageBtn: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center',
  },
  imagePreviewThumb: { width: 40, height: 40, borderRadius: 8 },
  imagePreviewText: { flex: 1, fontSize: 11, color: Colors.white, textAlign: 'right' },
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end',
    padding: Spacing.sm, borderTopWidth: 1.5, borderTopColor: Colors.black,
    backgroundColor: Colors.white, gap: Spacing.xs,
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
  imageBtn: {
    width: 46, height: 46, borderRadius: Radius.md, borderWidth: 1.5,
    borderColor: Colors.black, alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
});
