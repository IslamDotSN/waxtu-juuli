package app.aflaha.focus

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** Une session, avec ses textes déjà traduits par l'app. Les instants sont en millisecondes. */
internal class Occurrence(json: JSONObject) {
  val prayerId: String = json.getString("prayerId")
  val startsAt = json.getLong("startsAt")
  val expiresAt = json.getLong("expiresAt")
  /** Phrase de l'écran de restriction. */
  val body: String = json.getString("body")
  /** Notification avant la session, puis pendant. */
  val waiting: String = json.getString("waiting")
  val running: String = json.getString("running")
}

/** Ce que l'app a prévu (voir `FocusPlan` dans `src/focus/native.ts`). */
internal class FocusPlan(json: JSONObject) {
  /** Jamais autre chose que la liste courte : ni Aflaha, ni le téléphone, ni les réglages. */
  val apps: Set<String> = json.getJSONArray("apps").strings().filter { it in ChoosableApps.packages }.toSet()
  val occurrences: List<Occurrence> =
    json.getJSONArray("occurrences").objects().map(::Occurrence).sortedBy { it.startsAt }
  private val texts = json.getJSONObject("texts")

  fun text(key: String): String = texts.getString(key)

  fun activeAt(now: Long, releases: Map<String, Long>): List<Occurrence> =
    occurrences.filter { it.startsAt <= now && now < it.expiresAt && (releases[it.prayerId] ?: 0) <= now }

  fun nextAfter(now: Long): Occurrence? = occurrences.firstOrNull { it.startsAt > now }

  /** Prochain début, prochaine fin ou prochaine reprise. `null` : le plan est terminé. */
  fun nextChange(now: Long, releases: Map<String, Long>): Long? =
    (occurrences.flatMap { listOf(it.startsAt, it.expiresAt) } + releases.values).filter { it > now }.minOrNull()

  private fun JSONArray.strings() = (0 until length()).map(::getString)

  private fun JSONArray.objects() = (0 until length()).map(::getJSONObject)
}

/** Le plan et les suspensions, gardés sur le téléphone pour marcher sans l'app et après un redémarrage. */
internal object FocusStore {
  const val PAUSE_MS = 15 * 60_000L
  private const val PREFS = "aflaha_focus"
  private const val PLAN = "plan"
  private const val RELEASES = "releases"

  private var loaded = false
  private var plan: FocusPlan? = null

  @Synchronized
  fun plan(context: Context): FocusPlan? {
    if (!loaded) {
      // Plan illisible : pas de restriction, plutôt que bloquer à tort.
      plan = prefs(context).getString(PLAN, null)?.let { runCatching { FocusPlan(JSONObject(it)) }.getOrNull() }
      loaded = true
    }
    return plan
  }

  @Synchronized
  fun save(context: Context, json: String) {
    plan = FocusPlan(JSONObject(json))
    loaded = true
    prefs(context).edit().putString(PLAN, json).apply()
  }

  @Synchronized
  fun clear(context: Context) {
    plan = null
    loaded = true
    prefs(context).edit().clear().apply()
  }

  /** Sessions suspendues par la personne : identifiant de la prière → fin de la suspension. */
  fun releases(context: Context): Map<String, Long> {
    val json = prefs(context).getString(RELEASES, null) ?: return emptyMap()
    return runCatching { JSONObject(json).let { o -> o.keys().asSequence().associateWith(o::getLong) } }
      .getOrDefault(emptyMap())
  }

  fun setReleases(context: Context, releases: Map<String, Long>) =
    prefs(context).edit().putString(RELEASES, JSONObject(releases).toString()).apply()

  /** Suspend les sessions en cours, pour 15 minutes ou jusqu'à leur fin. Ne coche aucune prière. */
  fun release(context: Context, untilEnd: Boolean) {
    val now = System.currentTimeMillis()
    val current = releases(context)
    val added = plan(context)?.activeAt(now, current).orEmpty()
      .associate { it.prayerId to if (untilEnd) it.expiresAt else minOf(it.expiresAt, now + PAUSE_MS) }
    setReleases(context, current.filterValues { it > now } + added)
  }

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
}
