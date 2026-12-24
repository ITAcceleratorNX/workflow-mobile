import { Tabs, useRouter, useSegments, type Href } from 'expo-router';
import React, { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomNav, BOTTOM_NAV_ROW_HEIGHT, bottomNavBottomInset } from '@/components/bottom-nav';
import { useBookingTabUiStore } from '@/stores/booking-tab-ui-store';
import { usePedometer } from '@/hooks/use-pedometer';
import { useSleepNotifications } from '@/hooks/use-sleep-notifications';
import { useStepsSync } from '@/hooks/use-steps-sync';
import { openAppHref } from '@/lib/widgets/navigation';
import { useAuthStore } from '@/stores/auth-store';
import { useDeepLinkStore } from '@/stores/deep-link-store';
import { useReopenStore } from '@/stores/reopen-store';

/** Совпадает с последним стопом градиента на `(tabs)/booking` — закрашивает запас под absolute BottomNav. */
const BOOKING_TAB_SCENE_UNDERLAY = '#281504';

/**
 * Имя вложенного экрана вкладки. Замена getFocusedRouteNameFromRoute из
 * @react-navigation: с SDK 56 expo-router с ним несовместим.
 */
function getNestedRouteName(route: { name: string; state?: unknown }): string {
  const nested = route.state as { routes?: { name: string }[]; index?: number } | undefined;
  if (!nested?.routes?.length) return route.name;
  const index = nested.index ?? nested.routes.length - 1;
  return nested.routes[index]?.name ?? route.name;
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const hideBookingFormNav = useBookingTabUiStore((s) => s.hideBottomNavForBookingForm);
  const router = useRouter();
  // Текущий экран вкладки: route.state в screenOptions expo-router заполняет не всегда, и тогда
  // навбар на карточке заявки скрыт (BottomNav читает состояние навигатора), а запас под него
  // оставался — внизу была пустая тёмная полоса.
  const segments = useSegments() as string[];
  const focusedNestedRoute = (tab: string) => (segments[1] === tab ? segments[2] : undefined);
  const pendingRequestId = useDeepLinkStore((s) => s.pendingRequestId);
  const setPendingRequestId = useDeepLinkStore((s) => s.setPendingRequestId);
  const pendingPostAuthHref = useDeepLinkStore((s) => s.pendingPostAuthHref);
  const setPendingPostAuthHref = useDeepLinkStore((s) => s.setPendingPostAuthHref);
  const isGuest = useAuthStore((s) => s.isGuest);
  const contentPaddingBottom = BOTTOM_NAV_ROW_HEIGHT + bottomNavBottomInset(insets.bottom);

  useEffect(() => {
    if (pendingRequestId != null) {
      setPendingRequestId(null);
      router.replace(`/(tabs)/requests/${pendingRequestId}`);
    }
  }, [pendingRequestId, setPendingRequestId, router]);

  // Экран из push или виджета, пришедший, пока приложение уже на вкладках (после splash и входа его
  // открывают app/index.tsx и экран входа). Поверх вкладок: «Назад» ведёт на них. В демо-режиме
  // переход ждёт входа: виджет сам отправляет на экран входа, а push в демо-режиме не откладывается.
  useEffect(() => {
    if (pendingPostAuthHref == null || isGuest) return;
    setPendingPostAuthHref(null);
    openAppHref(router, pendingPostAuthHref, 'push');
  }, [pendingPostAuthHref, setPendingPostAuthHref, isGuest, router]);

  // Раздел, с которым приложение открылось заново после смены организации. Поверх главной: «Назад» ведёт на неё.
  useEffect(() => {
    const href = useReopenStore.getState().takeHref();
    if (href !== null && href !== '/') router.push(href as Href, { withAnchor: true });
  }, [router]);

  // Сбор данных шагомера (источник: iOS — Motion & Fitness / Core Motion, Android — счётчик шагов)
  usePedometer();
  // Синк шагов на сервер для пуш-уведомлений в фоне
  useStepsSync();
  // Планирование уведомлений сна (Пора ложиться / Оцени сон)
  useSleepNotifications();

  return (
    <Tabs
      tabBar={(props) => <BottomNav {...props} />}
      screenOptions={({ route }) => {
        const nestedRoute = focusedNestedRoute(route.name) ?? getNestedRouteName(route);
        const isCreateRequest = route.name === 'requests' && nestedRoute === 'create';
        const isRequestDetail = route.name === 'requests' && nestedRoute === '[id]';
        const paddingBottom =
          route.name === 'help'
            ? 0
            : isCreateRequest || isRequestDetail
              ? 0
              : route.name === 'booking' && hideBookingFormNav
                ? 0
                : contentPaddingBottom;
        return {
          headerShown: false,
          tabBarShowLabel: false,
          tabBarTransparent: true,
          tabBarStyle: { position: 'absolute' },
          /** Запас под кастомный absolute BottomNav; 0 там, где навбар скрыт (help, create, карточка заявки). */
          sceneStyle: {
            paddingBottom,
            ...(route.name === 'booking' && paddingBottom > 0
              ? { backgroundColor: BOOKING_TAB_SCENE_UNDERLAY }
              : {}),
          },
        };
      }}>
      <Tabs.Screen name="index" options={{ title: 'Главная' }} />
      <Tabs.Screen name="booking" options={{ title: 'Бронь' }} />
      <Tabs.Screen name="requests" options={{ title: 'Заявки' }} />
      <Tabs.Screen name="help" options={{ title: 'Сообщение' }} />
      <Tabs.Screen name="profile" options={{ title: 'Профиль' }} />
      {/* Своей кнопки в панели нет: разделы открываются с главной. */}
      <Tabs.Screen name="organizations" options={{ title: 'Организации', popToTopOnBlur: true }} />
      <Tabs.Screen name="admin-worker/office" options={{ title: 'Управление офисом', popToTopOnBlur: true }} />
    </Tabs>
  );
}
