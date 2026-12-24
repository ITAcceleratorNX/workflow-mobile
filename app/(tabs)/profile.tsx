import { useScopedState } from '@/hooks/use-scoped-state';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BOTTOM_NAV_ROW_HEIGHT, bottomNavBottomInset } from '@/components/bottom-nav';
import { Button, TextInput } from '@/components/ui';
import { LogsViewer } from '@/components/logs-viewer';
import { ProfileTabs, type ProfileTab } from '@/components/profile-tabs';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ROLE_TRANSLATIONS } from '@/constants/profile';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useToast } from '@/context/toast-context';
import {
  changePassword,
  removeEmail,
  sendEmailVerificationCode,
  updateOwnProfile,
  verifyEmail,
} from '@/lib/profile-api';
import { formatPhone } from '@/lib';
import { POSITION_MAX_LENGTH, positionForSave } from '@/lib/employee-display';
import { unregisterPushTokenFromBackend } from '@/lib/pushNotifications';
import { signOut } from '@/lib/session';
import { useAuthStore, type AuthState } from '@/stores/auth-store';

/** Правки профиля до «Сохранить»: «Отмена» их просто отбрасывает. */
type ProfileDraft = { full_name: string; phone: string; position: string };

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // Профиль — вошедшего, а не того, в чьей роли он работает в панели организации.
  const user = useAuthStore((state: AuthState) => state.account);
  const role = user?.role ?? null;
  const actingRole = useAuthStore((state: AuthState) => state.role);
  const updateUser = useAuthStore((state: AuthState) => state.updateUser);
  const isGuest = useAuthStore((state: AuthState) => state.isGuest);

  const text = useThemeColor({}, 'text');
  const textMuted = useThemeColor({}, 'textMuted');
  const errorColor = useThemeColor({}, 'error');
  const border = useThemeColor({}, 'border');
  const primary = useThemeColor({}, 'primary');
  const success = useThemeColor({}, 'success');
  const { show: showToast } = useToast();

  const [activeTab, setActiveTab] = useScopedState<ProfileTab>(role, 'profile');

  // Profile tab state
  const [profileDraft, setProfileDraft] = useState<ProfileDraft | null>(null);
  const isEditingProfile = profileDraft != null;
  const [profileError, setProfileError] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Email verification state
  const [email, setEmail] = useState(user?.email ?? '');
  const [verificationCode, setVerificationCode] = useState('');
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isRemovingEmail, setIsRemovingEmail] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [emailSuccess, setEmailSuccess] = useState('');

  // Password tab state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Поле показывает сохранённый email и сбрасывается вслед за ним (в том числе после удаления);
  // стёртое пользователем поле остаётся пустым, а не подставляет старый адрес.
  const [shownSavedEmail, setShownSavedEmail] = useState(user?.email);
  if (shownSavedEmail !== user?.email) {
    setShownSavedEmail(user?.email);
    setEmail(user?.email ?? '');
  }

  useEffect(() => {
    if (!user) {
      router.replace('/login');
    }
  }, [user, router]);

  const handleUnauthorized = useCallback(() => {
    router.replace('/login');
  }, [router]);

  const startEditingProfile = useCallback(() => {
    if (!user) return;
    setProfileError('');
    setProfileDraft({ full_name: user.full_name ?? '', phone: user.phone ?? '', position: user.position ?? '' });
  }, [user]);

  const cancelEditingProfile = useCallback(() => {
    setProfileDraft(null);
    setProfileError('');
  }, []);

  const handlePhoneChange = useCallback((value: string) => {
    const formatted = formatPhone(value);
    setProfileDraft((prev) => (prev ? { ...prev, phone: formatted } : prev));
  }, []);

  const handleSaveProfile = useCallback(async () => {
    if (!profileDraft) return;
    setProfileError('');
    const next = {
      full_name: profileDraft.full_name.trim(),
      phone: profileDraft.phone,
      position: positionForSave(profileDraft.position),
    };
    if (!next.full_name || !next.phone) {
      setProfileError('ФИО и Номер обязательны.');
      return;
    }

    // Демо-профиль: не отправляем запросы на реальный backend
    if (isGuest) {
      updateUser(next);
      setProfileDraft(null);
      showToast({
        title: 'Демо режим',
        description: 'Изменения сохранены только на этом устройстве.',
        variant: 'success',
      });
      return;
    }

    setIsSavingProfile(true);
    const result = await updateOwnProfile(next);
    setIsSavingProfile(false);

    if (!result.ok) {
      if (result.unauthorized) {
        handleUnauthorized();
        return;
      }
      setProfileError(result.error);
      return;
    }
    // Профиль после сохранения: задачи и списки выбора читают должность с сервера сами.
    const saved = result.data;
    updateUser({ full_name: saved.full_name, phone: saved.phone, position: saved.position ?? null });
    setProfileDraft(null);
    showToast({
      title: 'Профиль обновлён',
      variant: 'success',
    });
  }, [profileDraft, handleUnauthorized, isGuest, showToast, updateUser]);

  const handleSendVerificationCode = useCallback(async () => {
    const emailToSend = email.trim();
    if (!emailToSend) {
      setEmailError('Введите email');
      return;
    }
    if (user?.email_verified && emailToSend === user?.email) {
      setEmailError('Email уже верифицирован');
      return;
    }

    // В демо-режиме не отправляем код на сервер
    if (isGuest) {
      setEmailSuccess('Демо: код "отправлен" (заглушка).');
      showToast({
        title: 'Демо режим',
        description: 'Код не отправляется на сервер в демо-версии.',
        variant: 'success',
      });
      return;
    }

    setIsSendingCode(true);
    setEmailError('');
    setEmailSuccess('');
    const result = await sendEmailVerificationCode(emailToSend);
    setIsSendingCode(false);

    if (!result.ok) {
      if (result.unauthorized) {
        handleUnauthorized();
        return;
      }
      setEmailError(result.error);
      return;
    }
    setEmail(emailToSend);
    setEmailSuccess('Код верификации отправлен на email');
    showToast({
      title: 'Код отправлен',
      description: 'Код верификации отправлен на email',
      variant: 'success',
    });
  }, [email, user?.email, user?.email_verified, handleUnauthorized, isGuest, showToast]);

  const handleRemoveEmail = useCallback(async () => {
    if (!user?.email || isRemovingEmail) return;
    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Удалить email?',
        role === 'admin-worker'
          ? 'Письма о новых заявках и другие уведомления на почту перестанут приходить. Указать email можно снова в любой момент.'
          : 'Уведомления на почту перестанут приходить. Указать email можно снова в любой момент.',
        [
          { text: 'Отмена', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Удалить', style: 'destructive', onPress: () => resolve(true) },
        ],
        { cancelable: true, onDismiss: () => resolve(false) }
      );
    });
    if (!confirmed) return;

    if (!isGuest) {
      setIsRemovingEmail(true);
      setEmailError('');
      setEmailSuccess('');
      const result = await removeEmail();
      setIsRemovingEmail(false);
      if (!result.ok) {
        if (result.unauthorized) {
          handleUnauthorized();
          return;
        }
        setEmailError(result.error);
        return;
      }
    }

    updateUser((prev) => (prev ? { ...prev, email: undefined, email_verified: false } : null));
    setVerificationCode('');
    setEmailError('');
    setEmailSuccess('');
    showToast({ title: 'Email удалён', variant: 'success' });
  }, [user?.email, isRemovingEmail, role, isGuest, handleUnauthorized, updateUser, showToast]);

  const handleVerifyEmail = useCallback(async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      setEmailError('Введите 6-значный код');
      return;
    }

    // В демо-режиме просто помечаем email как верифицированный локально
    if (isGuest) {
      const emailToUpdate = email.trim() || user?.email;
      updateUser((prev) =>
        prev ? { ...prev, email: emailToUpdate ?? '', email_verified: true } : null
      );
      setVerificationCode('');
      setEmailSuccess('Демо: email помечен как верифицированный.');
      showToast({
        title: 'Демо режим',
        description: 'Статус верификации изменён только локально.',
        variant: 'success',
      });
      return;
    }

    setIsVerifying(true);
    setEmailError('');
    const result = await verifyEmail(verificationCode);
    setIsVerifying(false);

    if (!result.ok) {
      if (result.unauthorized) {
        handleUnauthorized();
        return;
      }
      setEmailError(result.error);
      return;
    }
    const emailToUpdate = email.trim() || user?.email;
    updateUser((prev) =>
      prev ? { ...prev, email: emailToUpdate ?? '', email_verified: true } : null
    );
    setVerificationCode('');
    setEmailSuccess('Email верифицирован');
    showToast({
      title: 'Email верифицирован',
      variant: 'success',
    });
  }, [verificationCode, email, user?.email, updateUser, handleUnauthorized, isGuest, showToast]);

  const handleChangePassword = useCallback(async () => {
    setPasswordError('');
    if (!oldPassword || !newPassword || !confirmPassword) {
      setPasswordError('Заполните все поля.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Пароли не совпадают.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('Пароль должен быть минимум 6 символов.');
      return;
    }

    // В демо-режиме не отправляем смену пароля на сервер
    if (isGuest) {
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast({
        title: 'Демо режим',
        description: 'Смена пароля недоступна в демо-версии.',
        variant: 'info',
      });
      return;
    }

    setIsChangingPassword(true);
    const result = await changePassword({
      currentPassword: oldPassword,
      newPassword,
    });
    setIsChangingPassword(false);

    if (!result.ok) {
      if (result.unauthorized) {
        handleUnauthorized();
        return;
      }
      setPasswordError(result.error);
      return;
    }
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    showToast({
      title: 'Пароль изменён',
      variant: 'success',
    });
  }, [oldPassword, newPassword, confirmPassword, handleUnauthorized, isGuest, showToast]);

  const handleLogout = useCallback(async () => {
    setIsLoggingOut(true);
    try {
      // В демо-режиме не дергаем backend при выходе
      if (!isGuest) {
        await unregisterPushTokenFromBackend();
      }
    } finally {
      // Сессию завершает и сервер: refresh-токен больше не продлит вход.
      await signOut();
      router.replace('/login');
    }
  }, [router, isGuest]);

  if (!user) {
    return null;
  }

  const isEmailBusy = isSendingCode || isVerifying || isRemovingEmail;
  /** «Код»: есть адрес и он не совпадает с уже подтверждённым. */
  const canSendEmailCode =
    !isEmailBusy && email.trim() !== '' && !(user?.email_verified && email.trim() === user?.email);
  const canRemoveEmail = !isEmailBusy && Boolean(user?.email);

  const showEmailVerificationBlock =
    (email.trim() || user?.email) &&
    (!user?.email_verified || emailSuccess?.includes('Код верификации отправлен'));

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboard}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: 12 + insets.top,
              paddingHorizontal: 18,
              paddingBottom:
                18 +
                BOTTOM_NAV_ROW_HEIGHT +
                bottomNavBottomInset(insets.bottom),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerRow}>
            <ThemedText style={styles.headerTitle}>Профиль</ThemedText>
            <Pressable
              onPress={() => router.push('/settings')}
              hitSlop={8}
              style={styles.settingsButton}
            >
              <MaterialIcons name="settings" size={22} color={text} />
            </Pressable>
          </View>

          <ProfileTabs
            activeTab={activeTab}
            onTabChange={setActiveTab}
            role={role}
          />

          {activeTab === 'profile' && (
            <>
              {/* Режим просмотра — без карточек, на всю ширину */}
              {!isEditingProfile && (
                <>
                  <ThemedText style={styles.profileName}>
                    {user?.full_name || '—'}
                  </ThemedText>
                  <ThemedText style={[styles.profileSubtitle, { color: textMuted }]}>
                    {role && ROLE_TRANSLATIONS[role] ? ROLE_TRANSLATIONS[role] : role ?? '—'}
                  </ThemedText>

                  <View style={styles.profileBlock}>
                    <View style={[styles.infoRow, styles.infoRowBorder, { borderBottomColor: border }]}>
                      <MaterialIcons name="phone" size={22} color={textMuted} />
                      <ThemedText style={[styles.infoLabel, { color: textMuted }]}>Телефон</ThemedText>
                      <ThemedText style={[styles.infoValue, { color: text }]} numberOfLines={1}>
                        {user?.phone || '—'}
                      </ThemedText>
                    </View>
                    <View style={[styles.infoRow, styles.infoRowBorder, { borderBottomColor: border }]}>
                      <MaterialIcons name="email" size={22} color={textMuted} />
                      <ThemedText style={[styles.infoLabel, { color: textMuted }]}>Email</ThemedText>
                      <View style={styles.infoValueWrap}>
                        <ThemedText style={[styles.infoValue, { color: text }]} numberOfLines={1}>
                          {user?.email || '—'}
                        </ThemedText>
                        {user?.email_verified && (
                          <MaterialIcons name="check-circle" size={20} color={success} />
                        )}
                      </View>
                    </View>
                    {role !== 'admin-worker' ? (
                      <View style={[styles.infoRow, styles.infoRowBorder, { borderBottomColor: border }]}>
                        <MaterialIcons name="business" size={22} color={textMuted} />
                        <ThemedText style={[styles.infoLabel, { color: textMuted }]}>Офис</ThemedText>
                        <ThemedText style={[styles.infoValue, { color: text }]} numberOfLines={1}>
                          {user?.office?.name ?? '—'}
                        </ThemedText>
                      </View>
                    ) : null}
                    {role === 'client' ? (
                      <View style={[styles.infoRow, styles.infoRowBorder, { borderBottomColor: border }]}>
                        <MaterialIcons name="apartment" size={22} color={textMuted} />
                        <ThemedText style={[styles.infoLabel, { color: textMuted }]}>Компания</ThemedText>
                        <ThemedText style={[styles.infoValue, { color: text }]} numberOfLines={1}>
                          {user?.company?.name ?? 'Не указана'}
                        </ThemedText>
                      </View>
                    ) : null}
                    {user?.position ? (
                      <View style={[styles.infoRow, styles.infoRowBorder, { borderBottomColor: border }]}>
                        <MaterialIcons name="work-outline" size={22} color={textMuted} />
                        <ThemedText style={[styles.infoLabel, { color: textMuted }]}>Должность</ThemedText>
                        <ThemedText style={[styles.infoValue, { color: text }]} numberOfLines={2}>
                          {user.position}
                        </ThemedText>
                      </View>
                    ) : null}
                    <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                      <MaterialIcons name="tag" size={22} color={textMuted} />
                      <ThemedText style={[styles.infoLabel, { color: textMuted }]}>ID</ThemedText>
                      <ThemedText style={[styles.infoValue, styles.idValue, { color: textMuted }]}>
                        #{user?.id}
                      </ThemedText>
                    </View>
                  </View>

                  <Pressable
                    onPress={startEditingProfile}
                    style={({ pressed }) => [
                      styles.editButton,
                      { borderColor: primary },
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    <MaterialIcons name="edit" size={20} color={primary} />
                    <ThemedText style={[styles.editButtonText, { color: primary }]}>
                      Редактировать профиль
                    </ThemedText>
                  </Pressable>

                  <Button
                    title={isLoggingOut ? 'Выходим...' : 'Выйти из аккаунта'}
                    onPress={handleLogout}
                    variant="secondary"
                    disabled={isLoggingOut}
                  />
                </>
              )}

              {/* Режим редактирования */}
              {profileDraft && (
                <>
                  <ThemedText style={styles.sectionTitle}>Редактирование профиля</ThemedText>
                  <ThemedText style={[styles.sectionSubtitle, { color: textMuted }]}>
                    Измените данные и нажмите «Сохранить»
                  </ThemedText>

                  <TextInput
                    label="ФИО"
                    value={profileDraft.full_name}
                    onChangeText={(t) => setProfileDraft((prev) => (prev ? { ...prev, full_name: t } : prev))}
                  />
                  <TextInput
                    label="Номер телефона"
                    placeholder="+7 XXX XXX XX XX"
                    value={profileDraft.phone}
                    onChangeText={handlePhoneChange}
                    keyboardType="phone-pad"
                    maxLength={19}
                  />
                  <TextInput
                    label="Должность"
                    placeholder="Например, Бухгалтер"
                    value={profileDraft.position}
                    onChangeText={(t) => setProfileDraft((prev) => (prev ? { ...prev, position: t } : prev))}
                    maxLength={POSITION_MAX_LENGTH}
                    autoCapitalize="sentences"
                    helperText="Видна коллегам рядом с вашим именем и помогает найти вас при назначении задач. На права не влияет."
                  />

                    <View style={styles.field}>
                    <View style={styles.labelRow}>
                      <ThemedText style={[styles.label, { color: text }]}>
                        Email
                      </ThemedText>
                      {user?.email_verified && (
                        <MaterialIcons name="check-circle" size={20} color={success} />
                      )}
                    </View>
                    <View style={styles.emailColumn}>
                      <View style={styles.emailInputFullWidth}>
                        <TextInput
                          placeholder="example@mail.com"
                          value={email}
                          onChangeText={(t) => {
                            setEmail(t);
                            setEmailError('');
                            setEmailSuccess('');
                          }}
                          keyboardType="email-address"
                          autoCapitalize="none"
                          editable={!isEmailBusy}
                        />
                      </View>
                      <View style={styles.emailActions}>
                        <Pressable
                          onPress={handleSendVerificationCode}
                          disabled={!canSendEmailCode}
                          style={({ pressed }) => [
                            styles.codeButton,
                            { borderColor: border },
                            !canSendEmailCode && styles.buttonDisabled,
                            pressed && styles.buttonPressed,
                          ]}
                        >
                          {isSendingCode ? (
                            <MaterialIcons name="hourglass-empty" size={20} color={textMuted} />
                          ) : (
                            <MaterialIcons name="mail" size={20} color={text} />
                          )}
                          <ThemedText style={[styles.codeButtonText, { color: text }]}>
                            {isSendingCode ? 'Отправка...' : 'Код'}
                          </ThemedText>
                        </Pressable>
                        {user?.email ? (
                          <Pressable
                            onPress={handleRemoveEmail}
                            disabled={!canRemoveEmail}
                            accessibilityRole="button"
                            accessibilityLabel="Удалить email"
                            style={({ pressed }) => [
                              styles.codeButton,
                              { borderColor: border },
                              !canRemoveEmail && styles.buttonDisabled,
                              pressed && styles.buttonPressed,
                            ]}
                          >
                            <MaterialIcons
                              name={isRemovingEmail ? 'hourglass-empty' : 'delete-outline'}
                              size={20}
                              color={isRemovingEmail ? textMuted : errorColor}
                            />
                            <ThemedText style={[styles.codeButtonText, { color: errorColor }]}>
                              {isRemovingEmail ? 'Удаление...' : 'Удалить'}
                            </ThemedText>
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                    {emailSuccess ? (
                      <ThemedText style={[styles.successText, { color: success }]}>
                        {emailSuccess}
                      </ThemedText>
                    ) : null}
                    {emailError ? (
                      <ThemedText style={[styles.errorText, { color: errorColor }]}>
                        {emailError}
                      </ThemedText>
                    ) : null}
                    {showEmailVerificationBlock && (
                      <View style={[styles.verificationBlock, { borderColor: border }]}>
                        <ThemedText style={[styles.label, { color: text }]}>
                          Код верификации
                        </ThemedText>
                        <View style={styles.verificationRow}>
                          <View style={styles.codeInputWrapper}>
                            <TextInput
                              placeholder="000000"
                              value={verificationCode}
                              onChangeText={(t) => {
                                setVerificationCode(t.replace(/\D/g, '').slice(0, 6));
                                setEmailError('');
                              }}
                              keyboardType="number-pad"
                              maxLength={6}
                              editable={!isVerifying}
                            />
                          </View>
                          <Pressable
                            onPress={handleVerifyEmail}
                            disabled={isVerifying || verificationCode.length !== 6}
                            style={({ pressed }) => [
                              styles.okButton,
                              { backgroundColor: primary },
                              (isVerifying || verificationCode.length !== 6) && styles.buttonDisabled,
                              pressed && styles.buttonPressed,
                            ]}
                          >
                            {isVerifying ? (
                              <MaterialIcons name="hourglass-empty" size={18} color="#fff" />
                            ) : (
                              <ThemedText style={styles.okButtonText}>OK</ThemedText>
                            )}
                          </Pressable>
                        </View>
                      </View>
                    )}
                  </View>

                  <View style={styles.field}>
                    <ThemedText style={[styles.label, { color: text }]}>Роль</ThemedText>
                    <View style={[styles.roleBadge, { borderColor: border }]}>
                      <ThemedText style={[styles.roleText, { color: text }]}>
                        {role && ROLE_TRANSLATIONS[role]
                          ? ROLE_TRANSLATIONS[role]
                          : role ?? '—'}
                      </ThemedText>
                    </View>
                  </View>

                  {role !== 'admin-worker' ? (
                    <View style={styles.field}>
                      <ThemedText style={[styles.label, { color: text }]}>Офис</ThemedText>
                      <ThemedText style={[styles.readOnlyValue, { color: textMuted }]}>
                        {user?.office?.name ?? '—'}
                      </ThemedText>
                    </View>
                  ) : null}

                  <View style={styles.editActions}>
                    <Pressable
                      onPress={cancelEditingProfile}
                      style={({ pressed }) => [
                        styles.cancelButton,
                        { borderColor: border },
                        pressed && styles.buttonPressed,
                      ]}
                    >
                      <ThemedText style={[styles.cancelButtonText, { color: text }]}>
                        Отмена
                      </ThemedText>
                    </Pressable>
                    <View style={styles.saveButtonWrap}>
                      <Button
                        title={isSavingProfile ? 'Сохранение...' : 'Сохранить'}
                        onPress={() => void handleSaveProfile()}
                        disabled={isSavingProfile}
                      />
                    </View>
                  </View>
                  {profileError ? (
                    <ThemedText style={[styles.errorText, { color: errorColor }]}>
                      {profileError}
                    </ThemedText>
                  ) : null}
                </>
              )}
            </>
          )}

          {activeTab === 'password' && (
            <>
              <ThemedText style={styles.sectionTitle}>Смена пароля</ThemedText>
              <TextInput
                label="Старый пароль"
                placeholder="••••••••"
                value={oldPassword}
                onChangeText={setOldPassword}
                secureTextEntry
              />
              <TextInput
                label="Новый пароль"
                placeholder="••••••••"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry
              />
              <TextInput
                label="Подтверждение"
                placeholder="••••••••"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
              />
              <Button
                title={
                  isChangingPassword ? 'Смена...' : 'Сменить пароль'
                }
                onPress={handleChangePassword}
                disabled={isChangingPassword}
              />
              {passwordError ? (
                <ThemedText style={[styles.errorText, { color: errorColor }]}>
                  {passwordError}
                </ThemedText>
              ) : null}
            </>
          )}

          {activeTab === 'logs' && role && ['admin-worker', 'department-head', 'manager'].includes(role) && (
            <LogsViewer userRole={actingRole ?? role} />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboard: {
    flex: 1,
  },
  scrollContent: {
    gap: 22,
    flexGrow: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '600',
  },
  settingsButton: {
    padding: 4,
  },
  header: {
    gap: 8,
  },
  title: {
    fontSize: 28,
    lineHeight: 40,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
  },
  profileName: {
    fontSize: 22,
    fontWeight: '600',
  },
  profileSubtitle: {
    fontSize: 15,
    marginTop: -8,
  },
  profileBlock: {
    width: '100%',
    marginTop: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    gap: 12,
    minHeight: 52,
  },
  infoRowBorder: {
    borderBottomWidth: 1,
  },
  infoLabel: {
    fontSize: 15,
    minWidth: 72,
  },
  infoValue: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'right',
    flexShrink: 1,
  },
  infoValueWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    marginTop: 8,
  },
  editButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  editActions: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'stretch',
    flexWrap: 'wrap',
  },
  cancelButton: {
    flex: 1,
    minWidth: 100,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  saveButtonWrap: {
    flex: 1,
    minWidth: 100,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  sectionSubtitle: {
    fontSize: 14,
    marginTop: -8,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emailColumn: {
    gap: 12,
  },
  emailInputFullWidth: {
    width: '100%',
  },
  emailActions: {
    flexDirection: 'row',
    gap: 8,
  },
  codeInputWrapper: {
    flex: 1,
  },
  codeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 48,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minWidth: 72,
  },
  codeButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  verificationBlock: {
    marginTop: 8,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  verificationRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  okButton: {
    height: 48,
    paddingHorizontal: 20,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 60,
  },
  okButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  roleText: {
    fontSize: 14,
    fontWeight: '500',
  },
  readOnlyValue: {
    fontSize: 16,
  },
  idValue: {
    fontSize: 14,
    fontFamily: 'monospace',
  },
  errorText: {
    fontSize: 14,
  },
  successText: {
    fontSize: 14,
  },
});
