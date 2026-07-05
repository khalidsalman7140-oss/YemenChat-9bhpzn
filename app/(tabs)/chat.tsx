/*
 * YemenChat - AI Website & App Builder Agent Chat
 * Features: WebView Preview, Image Generation, Website Builder, File Download, Referral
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
  Dimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { WebView } from 'react-native-webview';
import { getSupabaseClient, useAuth, useAlert } from '@/template';
import { Colors, Spacing, FontSize, Radius, Shadow } from '@/constants/theme';
import { FunctionsHttpError } from '@supabase/supabase-js';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ── App real sharing link ──
export const APP_REAL_LINK = 'https://preview-react-9b0nox-eb983whdwccgykvc5szktc.onspace.build';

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
  generatedImageUrl?: string;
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
  '🖼️ صمم لي صورة إعلانية عربية',
  '📱 انشئ لاندنج بيج جميل',
];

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

function buildPreviewHtml(htmlCode: string, cssCode?: string, jsCode?: string): string {
  if (htmlCode.includes('<!DOCTYPE') || htmlCode.includes('<html')) {
    return htmlCode;
  }
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  ${cssCode || ''}
</style>
</head>
<body>
${htmlCode}
<script>${jsCode || ''}<\/script>
</body>
</html>`;
}

async function imageUriToBase64(uri: string): Promise<string> {
  try {
    return await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  } catch { return ''; }
}

export default function ChatScreen() {
  const { user } = useAuth();
  const { showAlert } = useAlert();
  const insets = useSafeAreaInsets();

  const [messages, setMessages] = useState<Message[]>([{
    id: 'welcome',
    role: 'assistant',
    content: 'مرحباً! أنا وكيل البناء الذكي 🤖\n\n**أستطيع:**\n• بناء مواقع كاملة (HTML/CSS/JS) مع معاينة فورية\n• تصميم صور إبداعية تدعم العربي 🎨\n• تحليل الصور وبناء مواقع منها\n• بناء تطبيقات موبايل بالكود الكامل\n• تنزيل الملفات مرتبة على هاتفك\n\nجرّب: "ابني موقع متجر" أو "صمم صورة إعلانية عربية" 🚀',
    createdAt: new Date(),
  }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);
  const [showProjects, setShowProjects] = useState(false);
  const [sessionId] = useState(`session-${Date.now()}`);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // Preview WebView state
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewHtml, setPreviewHtml] = useState('');
  const [previewTitle, setPreviewTitle] = useState('معاينة الموقع');

  // Image generation modal
  const [imgGenVisible, setImgGenVisible] = useState(false);
  const [imgPrompt, setImgPrompt] = useState('');
  const [imgAspect, setImgAspect] = useState<'1:1' | '16:9' | '9:16' | '4:3'>('1:1');
  const [imgLoading, setImgLoading] = useState(false);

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

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { showAlert('تنبيه', 'يرجى السماح بالوصول إلى معرض الصور'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      setSelectedImage(result.assets[0].uri);
    }
  };

  // ── Open Preview WebView ──
  const openPreview = (msg: Message) => {
    if (!msg.htmlCode) { showAlert('تنبيه', 'لا يوجد كود HTML للمعاينة'); return; }
    const html = buildPreviewHtml(msg.htmlCode, msg.cssCode, msg.jsCode);
    const titleMatch = msg.content.match(/مشروع:\s*([^\n*]+)/);
    setPreviewTitle(titleMatch ? titleMatch[1].trim() : 'معاينة الموقع');
    setPreviewHtml(html);
    setPreviewVisible(true);
  };

  // ── Download files ──
  const downloadProjectFiles = async (msg: Message) => {
    if (!msg.htmlCode && !msg.cssCode && !msg.jsCode) {
      showAlert('تنبيه', 'لا توجد ملفات للتحميل'); return;
    }
    try {
      const timestamp = Date.now();
      const projectDir = `${FileSystem.documentDirectory}YemenChat_Project_${timestamp}/`;
      await FileSystem.makeDirectoryAsync(projectDir, { intermediates: true });
      const files: string[] = [];
      if (msg.htmlCode) {
        await FileSystem.writeAsStringAsync(`${projectDir}index.html`, msg.htmlCode);
        files.push('index.html');
      }
      if (msg.cssCode) {
        await FileSystem.writeAsStringAsync(`${projectDir}style.css`, msg.cssCode);
        files.push('style.css');
      }
      if (msg.jsCode) {
        await FileSystem.writeAsStringAsync(`${projectDir}script.js`, msg.jsCode);
        files.push('script.js');
      }
      await FileSystem.writeAsStringAsync(`${projectDir}README.txt`,
        `مشروع يمن شات\n\nالملفات:\n${files.map(f => '- ' + f).join('\n')}\n\nالمطور: خالد سلمان\nواتساب: +967783701365\n\nافتح index.html في أي متصفح`
      );
      const mainFile = `${projectDir}${msg.htmlCode ? 'index.html' : 'style.css'}`;
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(mainFile, { mimeType: 'text/html', dialogTitle: 'تحميل ملفات المشروع' });
      } else {
        showAlert('تم الحفظ', `محفوظ في:\n${projectDir}`);
      }
    } catch (err: any) { showAlert('خطأ', err.message); }
  };

  // ── Push to GitHub ──
  const pushToGitHub = async (msg: Message) => {
    Linking.openURL('https://github.com/new');
    showAlert('رفع على GitHub', 'أنشئ مستودعاً جديداً وأضف ملفاتك المحملة.\n\nللرفع التلقائي تواصل مع المطور:', [
      { text: 'واتساب', onPress: () => Linking.openURL('https://wa.me/967783701365?text=أريد رفع مشروعي على GitHub') },
      { text: 'حسناً', style: 'cancel' },
    ]);
  };

  // ── Share app with referral ──
  const shareAppLink = async () => {
    const client = getSupabaseClient();
    let refCode = '';
    if (user) {
      const { data } = await client.from('user_profiles').select('referral_code').eq('id', user.id).single();
      refCode = data?.referral_code || '';
    }
    const link = refCode ? `${APP_REAL_LINK}?ref=${refCode}` : APP_REAL_LINK;
    await Share.share({
      message: `🚀 منصة يمن شات (YemenChat)\nخدمات رقمية شاملة لليمنيين\n\nادخل من هنا:\n${link}\n\nالمطور: خالد سلمان | واتساب: +967783701365`,
      url: link,
      title: 'يمن شات - YemenChat',
    });
  };

  // ── Generate Image ──
  const generateImage = async () => {
    if (!imgPrompt.trim()) { showAlert('تنبيه', 'أدخل وصف الصورة المطلوبة'); return; }
    setImgLoading(true);
    try {
      const client = getSupabaseClient();
      const { data, error } = await client.functions.invoke('yemenchat-ai', {
        body: {
          action: 'generate_image',
          prompt: imgPrompt,
          userId: user?.id || 'anon',
          aspectRatio: imgAspect,
        },
      });

      if (error) {
        let errMsg = error.message;
        if (error instanceof FunctionsHttpError) {
          try { const t = await error.context?.text(); errMsg = t || errMsg; } catch {}
        }
        showAlert('خطأ في توليد الصورة', errMsg);
        return;
      }

      if (data?.imageUrl) {
        const genMsg: Message = {
          id: Date.now().toString(),
          role: 'assistant',
          content: `🎨 تم تصميم الصورة بنجاح!\n\n${data.text || ''}`,
          generatedImageUrl: data.imageUrl,
          createdAt: new Date(),
        };
        setMessages((prev) => [...prev, genMsg]);
        setImgGenVisible(false);
        setImgPrompt('');
        if (user) {
          await client.from('chat_messages').insert([
            { user_id: user.id, session_id: sessionId, role: 'user', content: `[طلب تصميم صورة]: ${imgPrompt}` },
            { user_id: user.id, session_id: sessionId, role: 'assistant', content: `تم تصميم الصورة: ${data.imageUrl}` },
          ]);
        }
      } else {
        showAlert('خطأ', data?.error || 'لم يتم توليد الصورة');
      }
    } catch (err: any) {
      showAlert('خطأ', err.message || 'فشل توليد الصورة');
    } finally {
      setImgLoading(false);
    }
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
      content: messageText || '🖼️ صورة لتحليلها وبناء موقع منها',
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

      const userContent: any[] = [];
      if (messageText) userContent.push({ type: 'text', text: messageText || 'حلل هذه الصورة وابنِ موقعاً مشابهاً لها' });
      if (imageBase64) {
        userContent.push({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } });
      }

      const finalMessages = [
        ...historyMessages,
        imageBase64 ? { role: 'user', content: userContent } : { role: 'user', content: messageText },
      ];

      const client = getSupabaseClient();
      const { data, error } = await client.functions.invoke('yemenchat-ai', {
        body: { messages: finalMessages, stream: false, hasImage: !!imageBase64 },
      });

      if (error) {
        let errMsg = error.message;
        if (error instanceof FunctionsHttpError) {
          try { const t = await error.context?.text(); errMsg = `[${error.context?.status}] ${t || errMsg}`; } catch {}
        }
        throw new Error(errMsg);
      }

      const reply = data?.choices?.[0]?.message?.content || 'عذراً، لم أتمكن من الرد.';
      const isWebsite = data?.meta?.isWebsite === true;
      const isProjectBuild = data?.meta?.isProjectBuild === true;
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
      setMessages((prev) => [...prev, {
        id: (Date.now() + 2).toString(),
        role: 'assistant',
        content: 'عذراً، حدث خطأ. تواصل مع المطور: +967783701365',
        createdAt: new Date(),
      }]);
    } finally {
      setLoading(false);
    }
  }, [input, messages, loading, user, sessionId, selectedImage]);

  const clearChat = () => {
    setMessages([{
      id: 'welcome2',
      role: 'assistant',
      content: 'محادثة جديدة! كيف يمكنني مساعدتك؟ 🤖',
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
          {item.imageUri ? (
            <Image source={{ uri: item.imageUri }} style={styles.msgImage} contentFit="cover" />
          ) : null}

          {item.isWebsite ? (
            <View style={styles.websiteBadge}>
              <MaterialIcons name="language" size={12} color={Colors.white} />
              <Text style={styles.websiteBadgeText}>موقع إلكتروني • جاهز للمعاينة</Text>
            </View>
          ) : item.isProject ? (
            <View style={styles.projectBadge}>
              <MaterialIcons name="rocket-launch" size={12} color={Colors.white} />
              <Text style={styles.projectBadgeText}>مشروع تطبيق</Text>
            </View>
          ) : null}

          <Text style={[styles.bubbleText, isUser ? styles.bubbleTextUser : styles.bubbleTextAI]}>
            {item.content}
          </Text>

          {/* Generated image */}
          {item.generatedImageUrl ? (
            <View style={styles.genImageWrap}>
              <Image
                source={{ uri: item.generatedImageUrl }}
                style={styles.genImage}
                contentFit="cover"
                transition={400}
              />
              <TouchableOpacity
                style={styles.saveImageBtn}
                onPress={() => Share.share({ url: item.generatedImageUrl!, message: 'صورة من وكيل يمن شات الذكي' })}
              >
                <MaterialIcons name="file-download" size={16} color={Colors.white} />
                <Text style={styles.saveImageText}>حفظ الصورة</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {hasFiles ? (
            <View style={styles.filesBadgeRow}>
              {item.htmlCode ? <View style={styles.fileBadge}><Text style={styles.fileBadgeText}>HTML</Text></View> : null}
              {item.cssCode ? <View style={[styles.fileBadge, { backgroundColor: '#2563EB' }]}><Text style={styles.fileBadgeText}>CSS</Text></View> : null}
              {item.jsCode ? <View style={[styles.fileBadge, { backgroundColor: '#D97706' }]}><Text style={styles.fileBadgeText}>JS</Text></View> : null}
            </View>
          ) : null}

          {hasFiles ? (
            <View style={styles.msgActions}>
              {/* ← PREVIEW BUTTON */}
              {item.htmlCode ? (
                <TouchableOpacity
                  style={[styles.msgActionBtn, { backgroundColor: '#2563EB', borderColor: '#2563EB' }]}
                  onPress={() => openPreview(item)}
                  activeOpacity={0.8}
                >
                  <MaterialIcons name="preview" size={16} color={Colors.white} />
                  <Text style={[styles.msgActionText, { color: Colors.white }]}>معاينة</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                style={styles.msgActionBtn}
                onPress={() => downloadProjectFiles(item)}
                activeOpacity={0.8}
              >
                <MaterialIcons name="file-download" size={16} color={Colors.black} />
                <Text style={styles.msgActionText}>تحميل</Text>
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
          {/* Share App Button */}
          <TouchableOpacity onPress={shareAppLink} style={styles.headerBtn}>
            <MaterialIcons name="share" size={20} color={Colors.black} />
          </TouchableOpacity>
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>وكيل البناء الذكي</Text>
          <View style={styles.onlineBadge}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>Gemini 3 Flash • مواقع + صور + تطبيقات</Text>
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
                const hasCode = !!html;
                const fakeMsg: Message = {
                  id: p.id, role: 'assistant', content: p.ai_response,
                  htmlCode: html || undefined, cssCode: css || undefined, jsCode: js || undefined,
                  createdAt: new Date(p.created_at), isWebsite: p.project_type === 'website',
                };
                return (
                  <View key={p.id} style={styles.projectItem}>
                    <View style={styles.projectItemInfo}>
                      <View style={styles.projectItemTop}>
                        <View style={[styles.projectTypeBadge, { backgroundColor: p.project_type === 'website' ? '#2563EB' : Colors.accent }]}>
                          <MaterialIcons name={p.project_type === 'website' ? 'language' : 'smartphone'} size={10} color={Colors.white} />
                          <Text style={styles.projectTypeBadgeText}>{p.project_type === 'website' ? 'موقع' : 'تطبيق'}</Text>
                        </View>
                        <Text style={styles.projectDate}>{new Date(p.created_at).toLocaleDateString('ar', { month: 'short', day: 'numeric' })}</Text>
                      </View>
                      <Text style={styles.projectTitle} numberOfLines={1}>{p.title}</Text>
                    </View>
                    <View style={styles.projectItemActions}>
                      {hasCode ? (
                        <>
                          <TouchableOpacity style={[styles.projectActionBtn, { backgroundColor: '#2563EB', borderColor: '#2563EB' }]} onPress={() => { setShowProjects(false); openPreview(fakeMsg); }}>
                            <MaterialIcons name="preview" size={16} color={Colors.white} />
                          </TouchableOpacity>
                          <TouchableOpacity style={[styles.projectActionBtn, { backgroundColor: Colors.black, borderColor: Colors.black }]} onPress={() => { setShowProjects(false); downloadProjectFiles(fakeMsg); }}>
                            <MaterialIcons name="file-download" size={16} color={Colors.white} />
                          </TouchableOpacity>
                        </>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>
      ) : null}

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.msgList}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={loading ? (
            <View style={styles.typingRow}>
              <View style={styles.aiAvatar}>
                <Image source={require('@/assets/images/yemenchat-logo.png')} style={styles.aiAvatarImg} contentFit="contain" />
              </View>
              <View style={styles.typingBubble}>
                <ActivityIndicator size="small" color={Colors.textMuted} />
                <Text style={styles.typingText}>الوكيل يعمل...</Text>
              </View>
            </View>
          ) : null}
        />

        {messages.length <= 1 ? (
          <View style={styles.quickWrap}>
            <Text style={styles.quickLabel}>جرّب:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
              {QUICK_QUESTIONS.map((q) => (
                <TouchableOpacity key={q} style={styles.quickChip} onPress={() => sendMessage(q)} activeOpacity={0.75}>
                  <Text style={styles.quickChipText}>{q}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {selectedImage ? (
          <View style={styles.imagePreviewBar}>
            <TouchableOpacity onPress={() => setSelectedImage(null)} style={styles.removeImageBtn}>
              <MaterialIcons name="close" size={18} color={Colors.white} />
            </TouchableOpacity>
            <Image source={{ uri: selectedImage }} style={styles.imagePreviewThumb} contentFit="cover" />
            <Text style={styles.imagePreviewText}>صورة جاهزة للإرسال</Text>
          </View>
        ) : null}

        {/* Input Bar */}
        <View style={styles.inputBar}>
          <TouchableOpacity
            style={[styles.sendBtn, ((!input.trim() && !selectedImage) || loading) && styles.sendBtnDisabled]}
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
            placeholder="اطلب موقع، تطبيق، أو تصميم صورة..."
            placeholderTextColor={Colors.textMuted}
            multiline
            maxLength={2000}
            textAlign="right"
          />
          {/* Image Design Button */}
          <TouchableOpacity style={[styles.imageBtn, { backgroundColor: '#7C3AED', borderColor: '#7C3AED' }]} onPress={() => setImgGenVisible(true)} activeOpacity={0.8}>
            <MaterialIcons name="auto-awesome" size={22} color={Colors.white} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.imageBtn} onPress={pickImage} activeOpacity={0.8}>
            <MaterialIcons name="add-photo-alternate" size={24} color={Colors.black} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* ──── WebView Preview Modal ──── */}
      <Modal visible={previewVisible} animationType="slide" onRequestClose={() => setPreviewVisible(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#1a1a2e' }} edges={['top']}>
          {/* Preview Header */}
          <View style={styles.previewHeader}>
            <TouchableOpacity onPress={() => setPreviewVisible(false)} style={styles.previewCloseBtn}>
              <MaterialIcons name="close" size={22} color={Colors.white} />
            </TouchableOpacity>
            <View style={styles.previewTitleWrap}>
              <MaterialIcons name="language" size={16} color="#60A5FA" />
              <Text style={styles.previewTitle} numberOfLines={1}>{previewTitle}</Text>
            </View>
            <TouchableOpacity
              style={styles.previewShareBtn}
              onPress={() => Share.share({ message: `موقع من يمن شات: ${APP_REAL_LINK}`, url: APP_REAL_LINK })}
            >
              <MaterialIcons name="share" size={20} color={Colors.white} />
            </TouchableOpacity>
          </View>

          {/* Browser Bar */}
          <View style={styles.browserBar}>
            <View style={styles.browserDots}>
              <View style={[styles.browserDot, { backgroundColor: '#FF5F57' }]} />
              <View style={[styles.browserDot, { backgroundColor: '#FFBD2E' }]} />
              <View style={[styles.browserDot, { backgroundColor: '#28CA41' }]} />
            </View>
            <View style={styles.browserUrl}>
              <MaterialIcons name="lock" size={12} color="#6B7280" />
              <Text style={styles.browserUrlText}>yemenchat.preview • localhost</Text>
            </View>
          </View>

          {/* WebView */}
          <WebView
            source={{ html: previewHtml }}
            style={{ flex: 1, backgroundColor: '#fff' }}
            javaScriptEnabled
            domStorageEnabled
            startInLoadingState
            renderLoading={() => (
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }}>
                <ActivityIndicator size="large" color={Colors.accent} />
                <Text style={{ marginTop: 12, color: '#666', fontSize: 14 }}>جاري تحميل الموقع...</Text>
              </View>
            )}
          />

          {/* Bottom bar */}
          <View style={[styles.previewBottomBar, { paddingBottom: insets.bottom + 4 }]}>
            <TouchableOpacity style={styles.previewBottomBtn} onPress={() => setPreviewVisible(false)}>
              <MaterialIcons name="close" size={20} color={Colors.white} />
              <Text style={styles.previewBottomBtnText}>إغلاق</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.previewBottomBtn, { backgroundColor: '#16A34A' }]}
              onPress={() => {
                setPreviewVisible(false);
                const msg = messages.find(m => m.htmlCode && buildPreviewHtml(m.htmlCode, m.cssCode, m.jsCode) === previewHtml);
                if (msg) downloadProjectFiles(msg);
              }}
            >
              <MaterialIcons name="file-download" size={20} color={Colors.white} />
              <Text style={styles.previewBottomBtnText}>تحميل الكود</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

      {/* ──── Image Generation Modal ──── */}
      <Modal visible={imgGenVisible} animationType="slide" transparent onRequestClose={() => setImgGenVisible(false)}>
        <View style={styles.imgGenOverlay}>
          <View style={styles.imgGenSheet}>
            <View style={styles.imgGenHeader}>
              <TouchableOpacity onPress={() => setImgGenVisible(false)}>
                <MaterialIcons name="close" size={24} color={Colors.black} />
              </TouchableOpacity>
              <Text style={styles.imgGenTitle}>🎨 تصميم صورة بالذكاء الاصطناعي</Text>
            </View>
            <Text style={styles.imgGenSub}>يدعم النصوص العربية الواضحة في الصورة</Text>

            <Text style={styles.imgGenLabel}>وصف الصورة المطلوبة</Text>
            <TextInput
              style={styles.imgGenInput}
              value={imgPrompt}
              onChangeText={setImgPrompt}
              placeholder="مثال: لوجو شركة يمنية بالعربي، خلفية زرقاء..."
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={3}
              textAlign="right"
              textAlignVertical="top"
            />

            <Text style={styles.imgGenLabel}>نسبة الأبعاد</Text>
            <View style={styles.aspectRow}>
              {(['1:1', '16:9', '9:16', '4:3'] as const).map((a) => (
                <TouchableOpacity
                  key={a}
                  style={[styles.aspectBtn, imgAspect === a && styles.aspectBtnActive]}
                  onPress={() => setImgAspect(a)}
                >
                  <Text style={[styles.aspectBtnText, imgAspect === a && styles.aspectBtnTextActive]}>{a}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.imgGenBtn, imgLoading && styles.imgGenBtnDisabled]}
              onPress={generateImage}
              disabled={imgLoading}
              activeOpacity={0.8}
            >
              {imgLoading ? (
                <ActivityIndicator color={Colors.white} />
              ) : (
                <>
                  <MaterialIcons name="auto-awesome" size={20} color={Colors.white} />
                  <Text style={styles.imgGenBtnText}>توليد الصورة الآن</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  onlineText: { fontSize: 9, color: '#10B981', fontWeight: '600' },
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
  projectsPanel: {
    backgroundColor: Colors.white, borderBottomWidth: 2, borderBottomColor: Colors.black,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
  },
  projectsPanelHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  projectsPanelTitle: { fontSize: FontSize.base, fontWeight: '800', color: Colors.black },
  noProjectsText: { fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'center', paddingVertical: 12 },
  projectItem: { flexDirection: 'row-reverse', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: Spacing.sm },
  projectItemInfo: { flex: 1 },
  projectItemTop: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, marginBottom: 4 },
  projectTypeBadge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 3, borderRadius: Radius.full, paddingHorizontal: 6, paddingVertical: 2 },
  projectTypeBadgeText: { fontSize: 9, color: Colors.white, fontWeight: '700' },
  projectDate: { fontSize: 10, color: Colors.textMuted },
  projectTitle: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.black, textAlign: 'right' },
  projectItemActions: { flexDirection: 'row', gap: 6 },
  projectActionBtn: { width: 34, height: 34, borderRadius: Radius.sm, borderWidth: 1.5, borderColor: Colors.black, alignItems: 'center', justifyContent: 'center' },
  msgList: { padding: Spacing.md, paddingBottom: Spacing.sm },
  msgRow: { marginBottom: Spacing.sm, flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  msgRowUser: { flexDirection: 'row' },
  msgRowAI: { flexDirection: 'row-reverse' },
  aiAvatar: { width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, borderColor: Colors.black, overflow: 'hidden', flexShrink: 0 },
  aiAvatarImg: { width: 32, height: 32 },
  bubble: { maxWidth: '88%', borderRadius: Radius.lg, padding: Spacing.sm, paddingHorizontal: 14 },
  bubbleUser: { backgroundColor: Colors.black, borderBottomRightRadius: 4 },
  bubbleAI: { backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.black, borderBottomLeftRadius: 4, ...Shadow.card },
  bubbleProject: { borderColor: Colors.accent, borderWidth: 2, backgroundColor: '#F0FFF4' },
  bubbleWebsite: { borderColor: '#2563EB', borderWidth: 2, backgroundColor: '#EFF6FF' },
  msgImage: { width: '100%', height: 180, borderRadius: Radius.md, marginBottom: 8 },
  websiteBadge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, backgroundColor: '#2563EB', borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 3, marginBottom: 8, alignSelf: 'flex-end' },
  websiteBadgeText: { fontSize: 9, color: Colors.white, fontWeight: '700' },
  projectBadge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, backgroundColor: Colors.accent, borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 3, marginBottom: 8, alignSelf: 'flex-end' },
  projectBadgeText: { fontSize: 9, color: Colors.white, fontWeight: '700' },
  bubbleText: { fontSize: FontSize.sm, lineHeight: 22, textAlign: 'right' },
  bubbleTextUser: { color: Colors.white },
  bubbleTextAI: { color: Colors.black },
  genImageWrap: { marginTop: 8, borderRadius: Radius.md, overflow: 'hidden' },
  genImage: { width: '100%', height: 200, borderRadius: Radius.md },
  saveImageBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, backgroundColor: '#16A34A', borderRadius: Radius.sm, paddingVertical: 7, paddingHorizontal: 12, marginTop: 6, alignSelf: 'flex-end' },
  saveImageText: { fontSize: 11, color: Colors.white, fontWeight: '700' },
  filesBadgeRow: { flexDirection: 'row-reverse', gap: 4, marginTop: 8, flexWrap: 'wrap' },
  fileBadge: { backgroundColor: '#16A34A', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  fileBadgeText: { fontSize: 9, color: Colors.white, fontWeight: '800', letterSpacing: 0.5 },
  msgActions: { flexDirection: 'row-reverse', gap: 6, marginTop: 10, flexWrap: 'wrap' },
  msgActionBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, borderWidth: 1.5, borderColor: Colors.black, borderRadius: Radius.sm, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: Colors.white },
  msgActionText: { fontSize: 11, fontWeight: '700', color: Colors.black },
  bubbleTime: { fontSize: 10, color: Colors.textMuted, textAlign: 'left', marginTop: 4 },
  typingRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, marginBottom: Spacing.sm },
  typingBubble: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, padding: Spacing.sm, paddingHorizontal: 14 },
  typingText: { fontSize: FontSize.sm, color: Colors.textMuted },
  quickWrap: { paddingHorizontal: Spacing.md, paddingBottom: Spacing.sm },
  quickLabel: { fontSize: FontSize.xs, color: Colors.textMuted, textAlign: 'right', marginBottom: 6 },
  quickChip: { backgroundColor: Colors.surface, borderRadius: Radius.full, borderWidth: 1.5, borderColor: Colors.black, paddingHorizontal: 12, paddingVertical: 7 },
  quickChipText: { fontSize: FontSize.sm, color: Colors.black, fontWeight: '600' },
  imagePreviewBar: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, paddingHorizontal: Spacing.md, paddingVertical: 8, backgroundColor: '#1e40af', borderTopWidth: 1, borderTopColor: '#1d4ed8' },
  removeImageBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  imagePreviewThumb: { width: 40, height: 40, borderRadius: 8 },
  imagePreviewText: { flex: 1, fontSize: 11, color: Colors.white, textAlign: 'right' },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', padding: Spacing.sm, borderTopWidth: 1.5, borderTopColor: Colors.black, backgroundColor: Colors.white, gap: Spacing.xs },
  textInput: { flex: 1, borderWidth: 1.5, borderColor: Colors.black, borderRadius: Radius.lg, paddingHorizontal: Spacing.md, paddingVertical: 10, fontSize: FontSize.base, color: Colors.black, maxHeight: 100, backgroundColor: Colors.white },
  sendBtn: { width: 46, height: 46, borderRadius: Radius.md, backgroundColor: Colors.black, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  sendBtnDisabled: { backgroundColor: '#999' },
  imageBtn: { width: 46, height: 46, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.black, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  // WebView Preview Modal
  previewHeader: { flexDirection: 'row-reverse', alignItems: 'center', backgroundColor: '#1a1a2e', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#2d2d4e', gap: 8 },
  previewCloseBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  previewTitleWrap: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  previewTitle: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.white, textAlign: 'right' },
  previewShareBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  browserBar: { flexDirection: 'row-reverse', alignItems: 'center', backgroundColor: '#0f0f1e', paddingHorizontal: 14, paddingVertical: 8, gap: 10 },
  browserDots: { flexDirection: 'row', gap: 5, flexShrink: 0 },
  browserDot: { width: 10, height: 10, borderRadius: 5 },
  browserUrl: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', gap: 6, backgroundColor: '#1e1e3a', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  browserUrlText: { fontSize: 11, color: '#9CA3AF', flex: 1, textAlign: 'right' },
  previewBottomBar: { flexDirection: 'row', gap: 8, paddingHorizontal: 14, paddingTop: 8, backgroundColor: '#1a1a2e', borderTopWidth: 1, borderTopColor: '#2d2d4e' },
  previewBottomBtn: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#374151', borderRadius: Radius.md, paddingVertical: 12 },
  previewBottomBtnText: { fontSize: FontSize.sm, color: Colors.white, fontWeight: '700' },
  // Image Generation Modal
  imgGenOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  imgGenSheet: { backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: Spacing.lg, paddingBottom: 40 },
  imgGenHeader: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  imgGenTitle: { fontSize: FontSize.lg, fontWeight: '800', color: Colors.black },
  imgGenSub: { fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'right', marginBottom: Spacing.md },
  imgGenLabel: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.black, textAlign: 'right', marginBottom: 6 },
  imgGenInput: { borderWidth: 1.5, borderColor: Colors.black, borderRadius: Radius.md, padding: Spacing.md, fontSize: FontSize.base, color: Colors.black, minHeight: 90, marginBottom: Spacing.md },
  aspectRow: { flexDirection: 'row-reverse', gap: 8, marginBottom: Spacing.lg },
  aspectBtn: { flex: 1, paddingVertical: 10, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.border, alignItems: 'center' },
  aspectBtnActive: { backgroundColor: '#7C3AED', borderColor: '#7C3AED' },
  aspectBtnText: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textMuted },
  aspectBtnTextActive: { color: Colors.white },
  imgGenBtn: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#7C3AED', borderRadius: Radius.md, paddingVertical: 15 },
  imgGenBtnDisabled: { backgroundColor: '#9CA3AF' },
  imgGenBtnText: { color: Colors.white, fontSize: FontSize.base, fontWeight: '800' },
});
