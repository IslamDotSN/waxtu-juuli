package app.aflaha.widgets

import android.content.Context
import org.json.JSONException
import org.json.JSONObject

/** Les moments préparés par l'app, gardés sur le téléphone pour marcher sans elle. */
internal class WidgetTimeline private constructor(private val json: JSONObject) {
  private val moments = json.getJSONArray("moments")
  private val expiresAt = json.getLong("expiresAt")

  /** Contenu à afficher à cet instant, ou null si les heures préparées ne le couvrent pas. */
  fun momentAt(now: Long): JSONObject? {
    if (now >= expiresAt) return null
    return (moments.length() - 1 downTo 0)
      .map { moments.getJSONObject(it) }
      .firstOrNull { it.getLong("at") <= now }
  }

  /** Prochain changement après cet instant, ou null s'il n'y en a plus. */
  fun nextChange(now: Long): Long? {
    val next = (0 until moments.length())
      .map { moments.getJSONObject(it).getLong("at") }
      .firstOrNull { it > now }
    return next ?: expiresAt.takeIf { it > now }
  }

  companion object {
    private const val PREFS = "aflaha_widgets"
    private const val KEY = "timeline"

    fun save(context: Context, json: String) {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, json).apply()
    }

    fun load(context: Context): WidgetTimeline? {
      val json = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null) ?: return null
      return try {
        WidgetTimeline(JSONObject(json))
      } catch (_: JSONException) {
        // Format d'une autre version de l'app : elle réécrira les données à sa prochaine ouverture.
        null
      }
    }
  }
}
