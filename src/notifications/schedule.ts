import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants, { ExecutionEnvironment } from 'expo-constants';

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export interface SendNotificationParams {
  title: string;
  body: string;
  data?: Record<string, unknown>;
  seconds?: number; // Se informado > 0, agenda para daqui a X segundos
  channelId?: string; // ID do canal no Android (ex: 'matches' ou 'general')
}

/**
 * Dispara uma notificação local imediatamente ou após um intervalo em segundos.
 * Retorna o ID da notificação agendada ou null caso não seja possível enviar.
 */
export async function sendLocalNotification({
  title,
  body,
  data = {},
  seconds = 0,
  channelId = 'matches',
}: SendNotificationParams): Promise<string | null> {
  if (Platform.OS === 'web') {
    console.warn('[Notifications] Notificações locais não são suportadas em navegadores Web.');
    return null;
  }

  try {
    const trigger: Notifications.NotificationTriggerInput =
      seconds > 0
        ? {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds,
            repeats: false,
          }
        : null;

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: 'default',
        ...(Platform.OS === 'android' && !isExpoGo ? { channelId } : {}),
      },
      trigger,
    });

    return notificationId;
  } catch (error) {
    console.error('[Notifications] Erro ao disparar notificação local:', error);
    return null;
  }
}

/**
 * Cancela uma notificação agendada pelo seu identificador.
 */
export async function cancelNotification(notificationId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.error(`[Notifications] Erro ao cancelar notificação ${notificationId}:`, error);
  }
}

/**
 * Cancela todas as notificações pendentes/agendadas.
 */
export async function cancelAllNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('[Notifications] Erro ao cancelar todas as notificações:', error);
  }
}

const PERIODIC_ID = 'futfoto-periodic';

/**
 * Agenda uma notificação local que se repete periodicamente (padrao: 60s).
 * Usa identificador fixo, entao chamadas repetidas nao duplicam.
 * Obs: no Android o intervalo minimo para repeticao e 60 segundos.
 */
export async function startPeriodicNotification(
  intervalSeconds: number = 60,
  title: string = 'FutFoto ⚽',
  body: string = 'Lembrete periódico do FutFoto.',
  channelId: string = 'matches'
): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(PERIODIC_ID).catch(() => {});
    await Notifications.scheduleNotificationAsync({
      identifier: PERIODIC_ID,
      content: {
        title,
        body,
        sound: 'default',
        ...(Platform.OS === 'android' && !isExpoGo ? { channelId } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(60, intervalSeconds),
        repeats: true,
      },
    });
  } catch (error) {
    console.error('[Notifications] Erro ao agendar notificação periódica:', error);
  }
}

export async function stopPeriodicNotification(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelScheduledNotificationAsync(PERIODIC_ID).catch(() => {});
}
