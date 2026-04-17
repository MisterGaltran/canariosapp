import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { navigationRef } from './navigationRef';

/**
 * Quando o usuário toca em uma notificação agendada (ovoscopia/anilhamento/
 * desmame), navega diretamente para o detalhe do casal responsável.
 *
 * Também trata o caso de o app ter sido aberto a partir de uma notificação
 * (getLastNotificationResponseAsync) — situação comum quando o app estava
 * morto no background.
 */
export function NotificationTapListener() {
  useEffect(() => {
    function navigateFromData(data: unknown) {
      if (!data || typeof data !== 'object' || !navigationRef.isReady()) return;
      const d = data as Record<string, unknown>;
      const kind = typeof d.kind === 'string' ? d.kind : '';
      if (kind === 'INVENTORY_EXPIRY') {
        const itemId = typeof d.itemId === 'string' ? d.itemId : null;
        if (itemId) navigationRef.navigate('InventoryItemEdit', { itemId });
        return;
      }
      const pairId = typeof d.pairId === 'string' ? d.pairId : null;
      if (pairId) navigationRef.navigate('PairDetail', { pairId });
    }

    Notifications.getLastNotificationResponseAsync()
      .then((resp) => {
        if (resp) navigateFromData(resp.notification.request.content.data);
      })
      .catch(() => {});

    const sub = Notifications.addNotificationResponseReceivedListener((resp) => {
      navigateFromData(resp.notification.request.content.data);
    });
    return () => sub.remove();
  }, []);

  return null;
}
