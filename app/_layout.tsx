import { DarkTheme, DefaultTheme, ThemeProvider , Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';

import { AppUpdateBanner } from '@/components/app-update-banner';
import { TemporaryPasswordGate } from '@/components/auth/temporary-password-gate';
import { DeepLinkHost } from '@/components/deep-link-host';
import { ErrorBoundary } from '@/components/error-boundary';
import { ForceUpdateGate } from '@/components/force-update-gate';
import { WorkspaceFrame } from '@/components/organizations/workspace-frame';
import { ReopenGate } from '@/components/reopen-gate';
import { SleepSurveyGate } from '@/components/sleep-survey-gate';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { PushNotificationsHost } from '@/components/push-notifications-host';
import { registerBackgroundStepsTask } from '@/lib/background-steps-sync';
import { registerBackgroundHealthyTask } from '@/lib/background-healthy-sync';
import { ToastProvider } from '@/context/toast-context';
import { WorkflowWidgetsHost } from '@/components/workflow-widgets-host';
import { registerWorkflowWidgetsTask } from '@/lib/widgets/background';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    registerBackgroundStepsTask();
    registerBackgroundHealthyTask();
    void registerWorkflowWidgetsTask();
  }, []);

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <ToastProvider>
            <TemporaryPasswordGate>
              <DeepLinkHost />
              <PushNotificationsHost />
              <WorkflowWidgetsHost />
              <SleepSurveyGate />
              <ReopenGate>
                <WorkspaceFrame>
                  <Stack screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="index" />
                    <Stack.Screen name="login/index" />
                    <Stack.Screen name="register" />
                    <Stack.Screen name="i/[code]" />
                    <Stack.Screen name="reset-password/index" />
                    <Stack.Screen name="privacy/index" />
                    <Stack.Screen name="(tabs)" />
                    <Stack.Screen name="client" options={{ presentation: 'card' }} />
                    <Stack.Screen name="steps" />
                    <Stack.Screen name="notifications" />
                  </Stack>
                </WorkspaceFrame>
              </ReopenGate>
            </TemporaryPasswordGate>
            <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
            <AppUpdateBanner />
            <ForceUpdateGate />
          </ToastProvider>
        </ThemeProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}
