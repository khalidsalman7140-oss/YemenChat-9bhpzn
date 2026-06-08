/*
 * YemenChat - Login / Register Screen
 * Authentication with Email OTP + Google OAuth
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { MaterialIcons, FontAwesome } from '@expo/vector-icons';
import { useAuth, useAlert, getSupabaseClient } from '@/template';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { Colors, Spacing, FontSize, Radius, Shadow } from '@/constants/theme';

type Mode = 'login' | 'register' | 'otp';

export default function LoginScreen() {
  const { sendOTP, verifyOTPAndLogin, signInWithPassword, signUpWithPassword, signInWithGoogle, operationLoading } = useAuth();
  const { showAlert } = useAlert();

  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      showAlert('تنبيه', 'الرجاء إدخال البريد الإلكتروني وكلمة المرور');
      return;
    }
    const { error } = await signInWithPassword(email.trim(), password);
    if (error) showAlert('خطأ في الدخول', error);
  };

  const handleSendOTP = async () => {
    if (!email.trim()) {
      showAlert('تنبيه', 'الرجاء إدخال البريد الإلكتروني');
      return;
    }
    if (password !== confirmPassword) {
      showAlert('تنبيه', 'كلمتا المرور غير متطابقتين');
      return;
    }
    if (password.length < 6) {
      showAlert('تنبيه', 'كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      return;
    }
    const { error } = await sendOTP(email.trim());
    if (error) {
      showAlert('خطأ', error);
    } else {
      setMode('otp');
      showAlert('تم الإرسال', 'تم إرسال رمز التحقق إلى بريدك الإلكتروني');
    }
  };

  const handleVerifyOTP = async () => {
    if (!otp.trim() || otp.length < 4) {
      showAlert('تنبيه', 'الرجاء إدخال رمز التحقق المكون من 4 أرقام');
      return;
    }
    const { error } = await verifyOTPAndLogin(email.trim(), otp, { password });
    if (error) showAlert('خطأ', error);
  };

  const handleGoogle = async () => {
    try {
      // Use yemenchat scheme for proper deep link
      const redirectUrl = AuthSession.makeRedirectUri({
        scheme: 'yemenchat',
        path: 'auth/callback',
      });
      const client = getSupabaseClient();
      const { data, error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          skipBrowserRedirect: true,
        },
      });
      if (error) {
        showAlert('خطأ', error.message);
        return;
      }
      if (data?.url) {
        const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUrl);
        if (result.type === 'success' && result.url) {
          const url = new URL(result.url);
          const accessToken = url.searchParams.get('access_token');
          const refreshToken = url.searchParams.get('refresh_token');
          if (accessToken) {
            await client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken || '' });
          } else {
            // Try hash fragment
            const hash = result.url.split('#')[1];
            if (hash) {
              const params = new URLSearchParams(hash);
              const at = params.get('access_token');
              const rt = params.get('refresh_token');
              if (at) await client.auth.setSession({ access_token: at, refresh_token: rt || '' });
            }
          }
        }
      }
    } catch (err: any) {
      showAlert('خطأ', err.message || 'فشل تسجيل الدخول بـ Google');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Logo */}
          <View style={styles.logoArea}>
            <Image
              source={require('@/assets/images/yemenchat-logo.png')}
              style={styles.logo}
              contentFit="contain"
              transition={200}
            />
            <Text style={styles.appName}>يمن شات</Text>
            <Text style={styles.appSub}>YemenChat</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            {mode === 'otp' ? (
              // OTP Verification
              <>
                <Text style={styles.cardTitle}>رمز التحقق</Text>
                <Text style={styles.cardSub}>
                  أدخل الرمز المرسل إلى {email}
                </Text>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>رمز التحقق (4 أرقام)</Text>
                  <TextInput
                    style={[styles.input, styles.otpInput]}
                    value={otp}
                    onChangeText={setOtp}
                    placeholder="0000"
                    keyboardType="number-pad"
                    maxLength={4}
                    textAlign="center"
                    placeholderTextColor={Colors.textMuted}
                  />
                </View>
                <TouchableOpacity
                  style={[styles.primaryBtn, operationLoading && styles.disabledBtn]}
                  onPress={handleVerifyOTP}
                  disabled={operationLoading}
                  activeOpacity={0.8}
                >
                  {operationLoading ? (
                    <ActivityIndicator color={Colors.white} />
                  ) : (
                    <Text style={styles.primaryBtnText}>تأكيد وإنشاء الحساب</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setMode('register')}>
                  <Text style={styles.linkText}>← العودة للتسجيل</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                {/* Mode Tabs */}
                <View style={styles.modeTabs}>
                  <TouchableOpacity
                    style={[styles.modeTab, mode === 'login' && styles.modeTabActive]}
                    onPress={() => setMode('login')}
                  >
                    <Text style={[styles.modeTabText, mode === 'login' && styles.modeTabTextActive]}>
                      دخول
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modeTab, mode === 'register' && styles.modeTabActive]}
                    onPress={() => setMode('register')}
                  >
                    <Text style={[styles.modeTabText, mode === 'register' && styles.modeTabTextActive]}>
                      حساب جديد
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Email */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>البريد الإلكتروني</Text>
                  <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    placeholder="example@email.com"
                    placeholderTextColor={Colors.textMuted}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    textAlign="right"
                  />
                </View>

                {/* Password */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>كلمة المرور</Text>
                  <View style={styles.passwordWrap}>
                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                      <MaterialIcons name={showPassword ? 'visibility' : 'visibility-off'} size={22} color={Colors.textMuted} />
                    </TouchableOpacity>
                    <TextInput
                      style={[styles.input, styles.passwordInput]}
                      value={password}
                      onChangeText={setPassword}
                      placeholder="••••••••"
                      placeholderTextColor={Colors.textMuted}
                      secureTextEntry={!showPassword}
                      textAlign="right"
                    />
                  </View>
                </View>

                {mode === 'register' && (
                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>تأكيد كلمة المرور</Text>
                    <TextInput
                      style={styles.input}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      placeholder="••••••••"
                      placeholderTextColor={Colors.textMuted}
                      secureTextEntry={!showPassword}
                      textAlign="right"
                    />
                  </View>
                )}

                {/* Primary Button */}
                <TouchableOpacity
                  style={[styles.primaryBtn, operationLoading && styles.disabledBtn]}
                  onPress={mode === 'login' ? handleLogin : handleSendOTP}
                  disabled={operationLoading}
                  activeOpacity={0.8}
                >
                  {operationLoading ? (
                    <ActivityIndicator color={Colors.white} />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      {mode === 'login' ? 'تسجيل الدخول' : 'إرسال رمز التحقق'}
                    </Text>
                  )}
                </TouchableOpacity>

                {/* Divider */}
                <View style={styles.orRow}>
                  <View style={styles.orLine} />
                  <Text style={styles.orText}>أو</Text>
                  <View style={styles.orLine} />
                </View>

                {/* Google */}
                <TouchableOpacity
                  style={styles.googleBtn}
                  onPress={handleGoogle}
                  disabled={operationLoading}
                  activeOpacity={0.8}
                >
                  <FontAwesome name="google" size={20} color="#DB4437" />
                  <Text style={styles.googleBtnText}>المتابعة مع Google</Text>
                </TouchableOpacity>
              </>
            )}
          </View>

          <Text style={styles.footerNote}>
            بالدخول توافق على شروط استخدام يمن شات وسياسة الخصوصية
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: {
    flexGrow: 1,
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
    alignItems: 'center',
  },
  logoArea: {
    alignItems: 'center',
    marginVertical: Spacing.xl,
  },
  logo: { width: 80, height: 80, borderRadius: 20 },
  appName: {
    fontSize: FontSize.title,
    fontWeight: '800',
    color: Colors.black,
    marginTop: Spacing.sm,
  },
  appSub: {
    fontSize: FontSize.base,
    color: Colors.accent,
    fontWeight: '600',
    letterSpacing: 1,
  },
  card: {
    width: '100%',
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.black,
    padding: Spacing.md,
    ...Shadow.card,
  },
  cardTitle: {
    fontSize: FontSize.xl,
    fontWeight: '800',
    color: Colors.black,
    textAlign: 'center',
    marginBottom: 4,
  },
  cardSub: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  modeTabs: {
    flexDirection: 'row-reverse',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: 4,
    marginBottom: Spacing.md,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  modeTabActive: { backgroundColor: Colors.black },
  modeTabText: { fontSize: FontSize.base, fontWeight: '600', color: Colors.textMuted },
  modeTabTextActive: { color: Colors.white },
  fieldGroup: { marginBottom: Spacing.md },
  label: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.black,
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
  otpInput: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 8,
    textAlign: 'center',
    paddingVertical: 16,
  },
  passwordWrap: { position: 'relative' },
  passwordInput: { paddingLeft: 48 },
  eyeBtn: {
    position: 'absolute',
    left: 12,
    top: 12,
    zIndex: 1,
    padding: 2,
  },
  primaryBtn: {
    backgroundColor: Colors.black,
    borderRadius: Radius.md,
    paddingVertical: 15,
    alignItems: 'center',
    marginBottom: Spacing.md,
    ...Shadow.card,
  },
  disabledBtn: { backgroundColor: '#555' },
  primaryBtnText: {
    color: Colors.white,
    fontSize: FontSize.base,
    fontWeight: '800',
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  orLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  orText: { fontSize: FontSize.sm, color: Colors.textMuted, fontWeight: '600' },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.black,
    borderRadius: Radius.md,
    paddingVertical: 13,
    gap: 8,
    backgroundColor: Colors.white,
  },
  googleBtnText: {
    fontSize: FontSize.base,
    fontWeight: '700',
    color: Colors.black,
  },
  linkText: {
    fontSize: FontSize.sm,
    color: Colors.accent,
    textAlign: 'center',
    fontWeight: '600',
    marginTop: Spacing.sm,
  },
  footerNote: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.lg,
    lineHeight: 18,
  },
});
