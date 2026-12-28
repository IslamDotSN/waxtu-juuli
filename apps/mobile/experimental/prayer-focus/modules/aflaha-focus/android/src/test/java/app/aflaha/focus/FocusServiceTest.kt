package app.aflaha.focus

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Looper
import android.os.Process
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.android.controller.ServiceController
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import org.robolectric.shadows.ShadowSettings
import java.io.File
import java.time.Duration

/** Essais simulés (Robolectric). Ils ne remplacent pas un vrai téléphone. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "w390dp-h844dp-xhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class FocusServiceTest {
  private val app = RuntimeEnvironment.getApplication()
  private val now = System.currentTimeMillis()
  private val minute = 60_000L

  private fun session(id: String, from: Long, to: Long) = JSONObject()
    .put("prayerId", id).put("startsAt", now + from * minute).put("expiresAt", now + to * minute)
    .put("body", "Timis entre à 19:05.").put("waiting", "wait $id").put("running", "running $id")

  private fun plan(vararg sessions: JSONObject, apps: List<String> = listOf("com.whatsapp")) = JSONObject()
    .put("apps", JSONArray(apps))
    .put("occurrences", JSONArray(sessions.toList()))
    .put(
      "texts",
      JSONObject(
        mapOf(
          "channel" to "Mode Rendez-vous",
          "title" to "Cette application peut attendre",
          "subtitle" to "C’est le moment de ton rendez-vous avec Allah",
          "back" to "Quand tu as prié, reviens dans Aflaha pour cocher ta prière.",
          "open" to "Ouvrir Aflaha",
          "leave" to "Revenir à l’accueil",
          "pause" to "Pause de 15 min",
          "end" to "Arrêter cette session",
        ),
      ),
    ).toString()

  private fun allow(usage: Boolean = true, overlay: Boolean = true) {
    shadowOf(app.getSystemService(AppOpsManager::class.java)).setMode(
      AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), app.packageName,
      if (usage) AppOpsManager.MODE_ALLOWED else AppOpsManager.MODE_IGNORED,
    )
    ShadowSettings.setCanDrawOverlays(overlay)
  }

  private fun open(packageName: String) =
    shadowOf(app.getSystemService(UsageStatsManager::class.java))
      .addEvent(packageName, System.currentTimeMillis() - 1, UsageEvents.Event.ACTIVITY_RESUMED)

  private fun start(): ServiceController<FocusService> =
    Robolectric.buildService(FocusService::class.java).create().startCommand(0, 1)

  private fun advance(seconds: Long) = shadowOf(Looper.getMainLooper()).idleFor(Duration.ofSeconds(seconds))

  private fun restricted(): Boolean {
    var shown = false
    while (true) {
      val intent = shadowOf(app).nextStartedActivity ?: return shown
      if (intent.component?.className == RestrictionActivity::class.java.name) shown = true
    }
  }

  private fun notification(service: ServiceController<FocusService>) =
    shadowOf(service.get()).lastForegroundNotification.extras.getString("android.text")

  @Before fun setUp() = allow()

  @After fun tearDown() = FocusStore.clear(app)

  @Test fun `montre l'écran seulement sur une appli choisie`() {
    FocusStore.save(app, plan(session("timis", -1, 60)))
    open("com.android.chrome")
    val service = start()
    assertFalse(restricted())
    assertEquals("running timis", notification(service))
    assertEquals(true, FocusService.status(app)["applied"])
    open("com.whatsapp")
    advance(1)
    assertTrue(restricted())
    service.destroy()
    assertFalse(FocusService.status(app)["applied"] == true)
  }

  @Test fun `attend la session suivante sans rien bloquer`() {
    FocusStore.save(app, plan(session("guewe", 60, 120)))
    open("com.whatsapp")
    val service = start()
    advance(3)
    assertFalse(restricted())
    assertEquals("wait guewe", notification(service))
    assertFalse(shadowOf(service.get()).isStoppedBySelf)
    service.destroy()
  }

  @Test fun `une prière cochée ne libère pas l'autre`() {
    FocusStore.save(app, plan(session("tisbar", -60, 10), session("takussan", -5, 60)))
    open("com.whatsapp")
    val service = start()
    assertTrue(restricted())
    // L'app retire la prière cochée du plan.
    FocusStore.save(app, plan(session("takussan", -5, 60)))
    service.startCommand(0, 2)
    assertTrue(restricted())
    FocusStore.save(app, plan(session("timis", 120, 180)))
    service.startCommand(0, 3)
    advance(3)
    assertFalse(restricted())
    service.destroy()
  }

  @Test fun `la pause et l'arrêt suspendent la session en cours`() {
    FocusStore.save(app, plan(session("timis", -1, 60), session("guewe", 90, 150)))
    FocusStore.release(app, untilEnd = false)
    val paused = FocusStore.releases(app).getValue("timis") - now
    assertTrue(paused in 15 * minute..15 * minute + 5_000)
    open("com.whatsapp")
    val service = start()
    advance(2)
    assertFalse(restricted())
    FocusStore.setReleases(app, emptyMap())
    service.startCommand(0, 2)
    assertTrue(restricted())
    FocusStore.release(app, untilEnd = true)
    assertEquals(mapOf("timis" to now + 60 * minute), FocusStore.releases(app))
    service.destroy()
  }

  @Test fun `s'arrête sans plan, sans session restante ou sans autorisation`() {
    FocusService.sync(app)
    assertNull(shadowOf(app).nextStartedService)
    FocusStore.save(app, plan(session("timis", -60, -1)))
    assertTrue(shadowOf(start().get()).isStoppedBySelf)
    FocusStore.save(app, plan(session("timis", -1, 60)))
    allow(usage = false)
    FocusService.sync(app)
    assertNull(shadowOf(app).nextStartedService)
    assertEquals(listOf("usage"), FocusPermissions.missing(app))
    allow(overlay = false)
    val service = start()
    assertTrue(shadowOf(service.get()).isStoppedBySelf)
    assertEquals(listOf("overlay"), FocusPermissions.missing(app))
  }

  @Test fun `ignore une appli hors de la liste courte`() {
    val saved = plan(session("timis", -1, 60), apps = listOf("com.android.settings", "com.android.dialer", app.packageName))
    FocusStore.save(app, saved)
    assertTrue(FocusStore.plan(app)!!.apps.isEmpty())
  }

  @Test fun `l'écran a ses cinq textes et ses quatre sorties`() {
    FocusStore.save(app, plan(session("timis", -1, 60)))
    val activity = Robolectric.buildActivity(RestrictionActivity::class.java).setup().get()
    val root = activity.window.decorView
    System.getenv("FOCUS_SCREENSHOT")?.let { path ->
      val bitmap = Bitmap.createBitmap(root.width, root.height, Bitmap.Config.ARGB_8888)
      root.draw(Canvas(bitmap))
      File(path).outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }
    val texts = texts(root)
    assertEquals(8, texts.size)
    texts.first { it.text == "Pause de 15 min" }.performClick()
    assertTrue(activity.isFinishing)
    assertTrue("timis" in FocusStore.releases(app))
    // Session suspendue : l'écran ne reste pas.
    assertTrue(Robolectric.buildActivity(RestrictionActivity::class.java).setup().get().isFinishing)
  }

  private fun texts(view: View): List<TextView> = when (view) {
    is TextView -> listOf(view)
    is ViewGroup -> (0 until view.childCount).flatMap { texts(view.getChildAt(it)) }
    else -> emptyList()
  }
}
