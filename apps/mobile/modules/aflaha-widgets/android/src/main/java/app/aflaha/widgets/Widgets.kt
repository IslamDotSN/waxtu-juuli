package app.aflaha.widgets

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONObject

/** Un widget posé sur l'écran d'accueil : Android appelle `onUpdate` quand il est ajouté et au démarrage. */
abstract class AflahaWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = Widgets.updateAll(context)
}

class PrayerWidgetProvider : AflahaWidgetProvider()

class DayWidgetProvider : AflahaWidgetProvider()

class FastWidgetProvider : AflahaWidgetProvider()

/** Une prière vient de commencer ou de finir, ou l'heure du téléphone a changé. */
class WidgetClockReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) = Widgets.updateAll(context)
}

internal object Widgets {
  /** Retard accepté quand Android ne permet pas de réveil à la minute (le minimum du système est 10 minutes). */
  private const val WINDOW_MS = 10 * 60_000L

  private val renderers = mapOf<Class<out AflahaWidgetProvider>, (Context, JSONObject?, Long) -> android.widget.RemoteViews>(
    PrayerWidgetProvider::class.java to WidgetViews::prayer,
    DayWidgetProvider::class.java to WidgetViews::day,
    FastWidgetProvider::class.java to WidgetViews::fast,
  )

  /** Redessine les widgets posés, puis programme le prochain changement. */
  fun updateAll(context: Context) {
    val manager = AppWidgetManager.getInstance(context) ?: return
    val now = System.currentTimeMillis()
    val timeline = WidgetTimeline.load(context)
    val moment = timeline?.momentAt(now)
    var placed = false
    for ((provider, render) in renderers) {
      val ids = manager.getAppWidgetIds(ComponentName(context, provider))
      if (ids.isEmpty()) continue
      placed = true
      manager.updateAppWidget(ids, render(context, moment, now))
    }
    schedule(context, if (placed) timeline?.nextChange(now) else null)
  }

  private fun schedule(context: Context, at: Long?) {
    val alarms = context.getSystemService(AlarmManager::class.java) ?: return
    val wake = PendingIntent.getBroadcast(
      context,
      0,
      Intent(context, WidgetClockReceiver::class.java),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    if (at == null) {
      alarms.cancel(wake)
      return
    }
    // RTC, sans réveiller l'écran : téléphone en veille, le widget se met à jour dès qu'on le rallume.
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()) {
      alarms.setExact(AlarmManager.RTC, at, wake)
    } else {
      alarms.setWindow(AlarmManager.RTC, at, WINDOW_MS, wake)
    }
  }
}
