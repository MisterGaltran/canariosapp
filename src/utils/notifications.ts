import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { ISODateString } from '../types/common';
import { parseISO } from './dates';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let permissionPromise: Promise<boolean> | null = null;

export async function ensureNotificationPermission(): Promise<boolean> {
  if (!permissionPromise) {
    permissionPromise = (async () => {
      const existing = await Notifications.getPermissionsAsync();
      if (existing.granted) return true;
      const req = await Notifications.requestPermissionsAsync();
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('manejo', {
          name: 'Alertas de manejo',
          importance: Notifications.AndroidImportance.HIGH,
          sound: 'default',
        });
      }
      return req.granted;
    })();
  }
  return permissionPromise;
}

interface ScheduleOpts {
  title: string;
  body: string;
  date: ISODateString; // dispara às 09:00 UTC local do dia
  data?: Record<string, unknown>;
}

export async function scheduleLocalAlert(opts: ScheduleOpts): Promise<string | null> {
  const granted = await ensureNotificationPermission();
  if (!granted) return null;
  const trigger = parseISO(opts.date);
  trigger.setUTCHours(12, 0, 0, 0); // 09:00 BRT aproximadamente
  if (trigger.getTime() <= Date.now()) return null; // não agendar passado
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: opts.title,
      body: opts.body,
      data: opts.data ?? {},
      sound: 'default',
    },
    trigger: { date: trigger, channelId: 'manejo' } as Notifications.DateTriggerInput,
  });
  return id;
}

export async function cancelAlert(id: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // silencioso — pode já ter disparado
  }
}

export interface ClutchAlertIds {
  ovoscopy: string | null;
  banding: string | null;
  weaning: string | null;
}

export async function scheduleClutchAlerts(params: {
  pairLabel: string;
  ovoscopyDueDate: ISODateString;
  bandingWindowStart: ISODateString;
  weaningDueDate: ISODateString;
  pairId: string;
  clutchId: string;
}): Promise<ClutchAlertIds> {
  const base = { pairId: params.pairId, clutchId: params.clutchId };
  const [ovoscopy, banding, weaning] = await Promise.all([
    scheduleLocalAlert({
      title: '🔦 Ovoscopia hoje',
      body: `Verifique os ovos do casal ${params.pairLabel}.`,
      date: params.ovoscopyDueDate,
      data: { ...base, kind: 'OVOSCOPY' },
    }),
    scheduleLocalAlert({
      title: '💍 Anilhamento',
      body: `Janela de anilhamento dos filhotes do casal ${params.pairLabel} começa hoje.`,
      date: params.bandingWindowStart,
      data: { ...base, kind: 'BANDING' },
    }),
    scheduleLocalAlert({
      title: '🍼 Desmame',
      body: `Hora de desmamar os filhotes do casal ${params.pairLabel}.`,
      date: params.weaningDueDate,
      data: { ...base, kind: 'WEANING' },
    }),
  ]);
  return { ovoscopy, banding, weaning };
}

export async function cancelClutchAlerts(ids: ClutchAlertIds): Promise<void> {
  await Promise.all([
    ids.ovoscopy ? cancelAlert(ids.ovoscopy) : null,
    ids.banding ? cancelAlert(ids.banding) : null,
    ids.weaning ? cancelAlert(ids.weaning) : null,
  ]);
}

export interface InventoryAlertIds {
  thirtyDays: string | null;
  sevenDays: string | null;
  onDay: string | null;
}

/**
 * Agenda 3 alertas para vencimento de item de estoque: 30 dias antes, 7 dias
 * antes e no dia. Datas já passadas são ignoradas silenciosamente.
 */
export async function scheduleInventoryExpiryAlerts(params: {
  itemId: string;
  itemName: string;
  expiryDate: ISODateString;
}): Promise<InventoryAlertIds> {
  const base = { itemId: params.itemId, kind: 'INVENTORY_EXPIRY' };
  const thirty = addDaysFromExpiry(params.expiryDate, -30);
  const seven = addDaysFromExpiry(params.expiryDate, -7);

  const [thirtyDays, sevenDays, onDay] = await Promise.all([
    scheduleLocalAlert({
      title: '📦 Estoque vence em 30 dias',
      body: `"${params.itemName}" vence em ${params.expiryDate.split('-').reverse().join('/')}.`,
      date: thirty,
      data: base,
    }),
    scheduleLocalAlert({
      title: '⏳ Estoque vence em 7 dias',
      body: `"${params.itemName}" vence em breve. Planeje reposição ou uso.`,
      date: seven,
      data: base,
    }),
    scheduleLocalAlert({
      title: '❌ Estoque vence hoje',
      body: `"${params.itemName}" vence hoje. Não use após esta data.`,
      date: params.expiryDate,
      data: base,
    }),
  ]);
  return { thirtyDays, sevenDays, onDay };
}

export async function cancelInventoryAlerts(ids: InventoryAlertIds): Promise<void> {
  await Promise.all([
    ids.thirtyDays ? cancelAlert(ids.thirtyDays) : null,
    ids.sevenDays ? cancelAlert(ids.sevenDays) : null,
    ids.onDay ? cancelAlert(ids.onDay) : null,
  ]);
}

function addDaysFromExpiry(expiryDate: ISODateString, delta: number): ISODateString {
  const d = parseISO(expiryDate);
  d.setUTCDate(d.getUTCDate() + delta);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
