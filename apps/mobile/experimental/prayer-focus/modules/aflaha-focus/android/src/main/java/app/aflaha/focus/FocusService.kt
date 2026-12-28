package app.aflaha.focus

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.util.Log

/** Téléphone redémarré, app mise à jour ou heure changée : on repart du plan enregistré. */
class FocusStartReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) = FocusService.sync(context)
}

/**
 * Pendant une session, écran allumé, regarde si une appli choisie est ouverte et montre un écran par-dessus.
 * Le reste du temps, il attend la session suivante sans rien lire.
 */
class FocusService : Service() {
  private val handler = Handler(Looper.getMainLooper())
  private val tick = Runnable { check() }
  private val screenOn = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = check()
  }

  private var shown: String? = null
  /** Seulement en mémoire, jamais enregistré ni écrit dans un journal. */
  private var foreground: String? = null
  private var readUntil = 0L

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    // L'horloge du Handler s'arrête quand le téléphone dort : on vérifie dès que l'écran se rallume.
    registerReceiver(screenOn, IntentFilter(Intent.ACTION_SCREEN_ON))
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    // Android exige la notification tout de suite, même si on s'arrête juste après.
    notify(FocusStore.plan(this), System.currentTimeMillis(), force = true)
    check()
    return START_STICKY
  }

  override fun onDestroy() {
    handler.removeCallbacks(tick)
    unregisterReceiver(screenOn)
    setWatching(false)
    super.onDestroy()
  }

  private fun check() {
    handler.removeCallbacks(tick)
    val now = System.currentTimeMillis()
    val plan = FocusStore.plan(this)
    val releases = FocusStore.releases(this)
    val change = plan?.nextChange(now, releases)
    if (plan == null || change == null || FocusPermissions.missing(this).isNotEmpty()) {
      stopSelf()
      return
    }
    notify(plan, now)
    val active = plan.activeAt(now, releases).isNotEmpty()
    setWatching(active)
    if (getSystemService(PowerManager::class.java)?.isInteractive == false) return
    if (active) {
      if (openedApp(now) in plan.apps) RestrictionActivity.show(this)
      handler.postDelayed(tick, POLL_MS)
    } else {
      handler.postDelayed(tick, minOf(change - now, MAX_WAIT_MS))
    }
  }

  /** Dernière appli passée au premier plan. */
  private fun openedApp(now: Long): String? {
    val usage = getSystemService(UsageStatsManager::class.java) ?: return null
    // Horloge reculée : on repart d'une lecture complète.
    val from = if (readUntil in 1..now) maxOf(readUntil, now - LOOKBACK_MS) else now - LOOKBACK_MS
    val events = usage.queryEvents(from, now) ?: return foreground
    val event = UsageEvents.Event()
    while (events.getNextEvent(event)) {
      // Même valeur que ACTIVITY_RESUMED, qui n'existe qu'à partir d'Android 10.
      @Suppress("DEPRECATION")
      if (event.eventType == UsageEvents.Event.MOVE_TO_FOREGROUND) foreground = event.packageName
    }
    // Android écrit certains événements avec un peu de retard : on relit les dernières secondes.
    readUntil = now - OVERLAP_MS
    return foreground
  }

  private fun notify(plan: FocusPlan?, now: Long, force: Boolean = false) {
    val active = plan?.activeAt(now, FocusStore.releases(this))?.lastOrNull()
    val text = active?.running ?: plan?.nextAfter(now)?.waiting ?: ""
    if (!force && text == shown) return
    shown = text
    val notification = notification(plan?.text("channel") ?: "Aflaha", text)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }
  }

  private fun notification(channel: String, text: String): Notification {
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      getSystemService(NotificationManager::class.java)
        ?.createNotificationChannel(NotificationChannel(CHANNEL, channel, NotificationManager.IMPORTANCE_LOW))
      Notification.Builder(this, CHANNEL)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this).setPriority(Notification.PRIORITY_LOW)
    }
    val open = packageManager.getLaunchIntentForPackage(packageName)?.let {
      PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }
    return builder
      .setSmallIcon(R.drawable.aflaha_focus_lock)
      .setColor(0xFF0F3D2B.toInt())
      .setContentTitle(channel)
      .setContentText(text)
      .setStyle(Notification.BigTextStyle().bigText(text))
      .setContentIntent(open)
      .setOngoing(true)
      .setShowWhen(false)
      .build()
  }

  companion object {
    private const val TAG = "AflahaFocus"
    private const val CHANNEL = "aflaha_focus"
    private const val NOTIFICATION_ID = 7031
    private const val POLL_MS = 700L
    private const val OVERLAP_MS = 2_000L
    private const val MAX_WAIT_MS = 15 * 60_000L
    /** Au premier contrôle, une appli peut être ouverte depuis longtemps. */
    private const val LOOKBACK_MS = 12 * 60 * 60_000L
    /** Temps laissé au service pour démarrer avant de dire qu'il ne marche pas. */
    private const val START_MS = 5_000L

    /** Prévient l'app ouverte que l'état a changé. */
    @Volatile var onChange: (() -> Unit)? = null
    @Volatile private var watching = false
    @Volatile private var failed = false
    @Volatile private var askedAt = 0L

    private fun setWatching(value: Boolean) {
      if (watching == value) return
      watching = value
      onChange?.invoke()
    }

    /** Démarre, met à jour ou arrête le service selon le plan enregistré. */
    fun sync(context: Context) {
      val service = Intent(context, FocusService::class.java)
      failed = false
      val plan = FocusStore.plan(context)
      val change = plan?.nextChange(System.currentTimeMillis(), FocusStore.releases(context))
      if (change == null || FocusPermissions.missing(context).isNotEmpty()) {
        context.stopService(service)
        return
      }
      askedAt = SystemClock.elapsedRealtime()
      try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(service)
        else context.startService(service)
      } catch (error: IllegalStateException) {
        // Android refuse parfois un démarrage en arrière-plan : l'app réessaie à la prochaine ouverture.
        failed = true
        Log.w(TAG, "Service non démarré", error)
      }
    }

    fun disable(context: Context) {
      FocusStore.clear(context)
      sync(context)
    }

    /** `applied` : le service surveille vraiment. `null` tant qu'il démarre. */
    fun status(context: Context): Map<String, Boolean?> {
      val starting = SystemClock.elapsedRealtime() - askedAt < START_MS
      val applied = if (watching) true else if (starting && !failed) null else false
      return mapOf("applied" to applied, "failed" to failed)
    }
  }
}
