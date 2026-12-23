import { useEffect } from 'react';
import { Linking } from 'react-native';

import { launchEnded } from '@/lib/launch';
import { openRequestFromLink, resolveRequestDeepLink } from '@/lib/shareRequest';
import { openWidgetUrl, rememberWidgetUrl } from '@/lib/widgets/navigation';
import { useDeepLinkStore } from '@/stores/deep-link-store';

/** Ссылки на заявки и переходы из виджетов: с которых приложение запустили и которые пришли, пока оно открыто. */
export function DeepLinkHost(): null {
  const setPendingRequestId = useDeepLinkStore((s) => s.setPendingRequestId);

  useEffect(() => {
    const handleUrl = (url: string) => {
      void resolveRequestDeepLink(url).then((parsed) => {
        if (parsed) openRequestFromLink(parsed.requestId);
      });
    };

    const initialUrlPromise = Linking.getInitialURL();
    void initialUrlPromise.then((url) => {
      if (!url || launchEnded() || rememberWidgetUrl(url)) return;
      void resolveRequestDeepLink(url).then((parsed) => {
        if (parsed) setPendingRequestId(parsed.requestId);
      });
    });

    const sub = Linking.addEventListener('url', ({ url }) => {
      void initialUrlPromise.then((initialUrl) => {
        if (url === initialUrl) return;
        if (openWidgetUrl(url)) return;
        handleUrl(url);
      });
    });
    return () => sub.remove();
  }, [setPendingRequestId]);

  return null;
}
