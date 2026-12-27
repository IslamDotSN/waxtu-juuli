package app.aflaha.widgets

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.SystemClock
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject

/** Dessine chaque widget. Les textes arrivent déjà écrits de `src/lib/widgetTimeline.ts`. */
internal object WidgetViews {
  fun prayer(context: Context, moment: JSONObject?, now: Long): RemoteViews {
    val prayer = moment?.optJSONObject("prayer") ?: return empty(context)
    return RemoteViews(context.packageName, R.layout.aflaha_widget_prayer).apply {
      setTextViewText(R.id.aflaha_label, prayer.getString("label"))
      setTextViewText(R.id.aflaha_name, prayer.getString("name"))
      setTextViewText(R.id.aflaha_hours, prayer.getString("hours"))
      setTextViewText(R.id.aflaha_countdown_label, prayer.getString("countdownLabel"))
      setCountdown(prayer.getLong("until"), now)
      val next = prayer.optJSONObject("next")
      setOptionalText(R.id.aflaha_next, next?.let { context.getString(R.string.aflaha_widget_next, it.getString("name"), it.getString("time")) })
      openOnClick(context, "")
    }
  }

  fun day(context: Context, moment: JSONObject?, now: Long): RemoteViews {
    val prayer = moment?.optJSONObject("prayer") ?: return empty(context)
    val day = moment.optJSONObject("day") ?: return empty(context)
    return RemoteViews(context.packageName, R.layout.aflaha_widget_day).apply {
      setTextViewText(R.id.aflaha_label, prayer.getString("label"))
      setTextViewText(R.id.aflaha_name, prayer.getString("name"))
      setTextViewText(R.id.aflaha_hours, prayer.getString("hours"))
      setTextViewText(R.id.aflaha_countdown_label, prayer.getString("countdownLabel"))
      setCountdown(prayer.getLong("until"), now)
      setOptionalText(R.id.aflaha_day_title, if (day.has("title")) day.getString("title") else null)
      removeAllViews(R.id.aflaha_rows)
      val rows = day.getJSONArray("rows")
      for (i in 0 until rows.length()) {
        val row = rows.getJSONObject(i)
        // Une mise en page par état : les couleurs claires ou sombres sont ainsi choisies par l'écran d'accueil.
        val layout = when (row.getString("state")) {
          "current" -> R.layout.aflaha_widget_day_current
          "next" -> R.layout.aflaha_widget_day_next
          "past" -> R.layout.aflaha_widget_day_past
          else -> R.layout.aflaha_widget_day_upcoming
        }
        val column = RemoteViews(context.packageName, layout)
        column.setTextViewText(R.id.aflaha_row_name, row.getString("name"))
        column.setTextViewText(R.id.aflaha_row_time, row.getString("time"))
        addView(R.id.aflaha_rows, column)
      }
      openOnClick(context, "")
    }
  }

  fun fast(context: Context, moment: JSONObject?, now: Long): RemoteViews {
    val fast = moment?.optJSONObject("fast") ?: return empty(context)
    val fasting = fast.has("until")
    val layout = if (fasting) R.layout.aflaha_widget_fast else R.layout.aflaha_widget_fast_idle
    return RemoteViews(context.packageName, layout).apply {
      setTextViewText(R.id.aflaha_label, fast.getString("label"))
      setTextViewText(R.id.aflaha_name, fast.getString("title"))
      setOptionalText(R.id.aflaha_detail, if (fast.has("detail")) fast.getString("detail") else null)
      if (fasting) {
        setTextViewText(R.id.aflaha_hours, fast.getString("time"))
        setCountdown(fast.getLong("until"), now)
      }
      openOnClick(context, fast.getString("page"))
    }
  }

  /** L'app n'a encore rien préparé, ou pas depuis une semaine. */
  private fun empty(context: Context) =
    RemoteViews(context.packageName, R.layout.aflaha_widget_empty).apply { openOnClick(context, "") }

  private fun RemoteViews.setOptionalText(id: Int, text: String?) {
    setViewVisibility(id, if (text == null) View.GONE else View.VISIBLE)
    if (text != null) setTextViewText(id, text)
  }

  /** Compte à rebours vivant : Android l'avance seul, sans redessiner le widget. */
  private fun RemoteViews.setCountdown(until: Long, now: Long) {
    setChronometer(R.id.aflaha_countdown, SystemClock.elapsedRealtime() + (until - now), null, true)
    setChronometerCountDown(R.id.aflaha_countdown, true)
  }

  private fun RemoteViews.openOnClick(context: Context, page: String) {
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse("aflaha:///$page")).setPackage(context.packageName)
    val open = PendingIntent.getActivity(
      context,
      0,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    setOnClickPendingIntent(android.R.id.background, open)
  }
}
