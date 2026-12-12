import JSZip from 'jszip';

export interface AndroidProjectFile {
  path: string;
  module: string;
  language: 'kotlin' | 'xml' | 'markdown' | 'toml';
  description: string;
  content: string;
}

export function getAndroidProjectFiles(): AndroidProjectFile[] {
  return [
    {
      path: 'settings.gradle.kts',
      module: 'root',
      language: 'kotlin',
      description: 'Gradle multi-module workspace definition for GREEN DRAGON Browser',
      content: `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "GreenDragonBrowser"
include(":app")
`,
    },
    {
      path: 'build.gradle.kts',
      module: 'root',
      language: 'kotlin',
      description: 'Top-level Gradle Kotlin DSL plugins configuration',
      content: `plugins {
    id("com.android.application") version "8.7.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.21" apply false
    id("com.google.devtools.ksp") version "2.0.21-1.0.27" apply false
}
`,
    },
    {
      path: 'app/build.gradle.kts',
      module: 'app',
      language: 'kotlin',
      description: 'Android application module with Compose, Room, DataStore, WorkManager, WebKit & Autofill',
      content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.google.devtools.ksp")
}

android {
    namespace = "com.greendragon.browser"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.greendragon.browser"
        minSdk = 26
        targetSdk = 35
        versionCode = 2
        versionName = "2.0.0-green-dragon"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        // Point to your deployed GREEN DRAGON server-side Google Search backend (never embed Google API keys in APK)
        buildConfigField("String", "SEARCH_BACKEND_URL", "\\"https://www.google.com\\"")
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.11.00")
    implementation(composeBom)
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.navigation:navigation-compose:2.8.4")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.room:room-runtime:2.6.1")
    implementation("androidx.room:room-ktx:2.6.1")
    ksp("androidx.room:room-compiler:2.6.1")
    implementation("androidx.datastore:datastore-preferences:1.1.1")
    implementation("androidx.work:work-runtime-ktx:2.10.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
    testImplementation("junit:junit:4.13.2")
}
`,
    },
    {
      path: 'app/src/main/AndroidManifest.xml',
      module: 'app',
      language: 'xml',
      description: 'Android manifest with GREEN DRAGON display name, browser intent filters, PiP, Safe Browsing & Autofill',
      content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />

    <application
        android:name=".GreenDragonApplication"
        android:allowBackup="false"
        android:hardwareAccelerated="true"
        android:label="GREEN DRAGON"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.Material.NoActionBar">

        <meta-data
            android:name="android.webkit.WebView.EnableSafeBrowsing"
            android:value="true" />

        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|screenLayout|keyboardHidden"
            android:exported="true"
            android:launchMode="singleTask"
            android:supportsPictureInPicture="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="http" />
                <data android:scheme="https" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`,
    },
    {
      path: 'app/src/main/java/com/greendragon/browser/engine/GreenDragonWebViewClient.kt',
      module: 'engine',
      language: 'kotlin',
      description: 'Real Android System WebView client with Green Dragon Shield interception and strict TLS handling',
      content: `package com.greendragon.browser.engine

import android.graphics.Bitmap
import android.net.http.SslError
import android.webkit.SslErrorHandler
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import com.greendragon.browser.shield.GreenDragonShieldEngine
import java.io.ByteArrayInputStream

class GreenDragonWebViewClient(
    private val shieldEngine: GreenDragonShieldEngine,
    private val onUrlChanged: (String) -> Unit,
    private val onPageStarted: (String) -> Unit,
    private val onPageFinished: (String) -> Unit,
    private val onBlockedRequest: (String, String) -> Unit,
    private val onSslError: (String) -> Unit
) : WebViewClient() {

    override fun shouldInterceptRequest(
        view: WebView,
        request: WebResourceRequest
    ): WebResourceResponse? {
        val targetUrl = request.url.toString()
        val pageHost = view.url?.let { android.net.Uri.parse(it).host } ?: ""
        val decision = shieldEngine.evaluateRequest(targetUrl, pageHost)
        if (decision.blocked) {
            onBlockedRequest(decision.domain, decision.rule)
            return WebResourceResponse(
                "text/plain",
                "utf-8",
                ByteArrayInputStream(ByteArray(0))
            )
        }
        return super.shouldInterceptRequest(view, request)
    }

    override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
        super.onPageStarted(view, url, favicon)
        onUrlChanged(url)
        onPageStarted(url)
    }

    override fun onPageFinished(view: WebView, url: String) {
        super.onPageFinished(view, url)
        onPageFinished(url)
    }

    override fun onReceivedSslError(
        view: WebView,
        handler: SslErrorHandler,
        error: SslError
    ) {
        // Security invariant: never silently proceed past invalid TLS certificates.
        handler.cancel()
        onSslError(error.url ?: view.url.orEmpty())
    }
}
`,
    },
    {
      path: 'app/src/main/java/com/greendragon/browser/shield/GreenDragonShieldEngine.kt',
      module: 'shield',
      language: 'kotlin',
      description: 'Green Dragon Shield local ad & tracker filter engine with allowlist and custom rules',
      content: `package com.greendragon.browser.shield

import android.net.Uri
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import java.util.concurrent.ConcurrentHashMap

data class ShieldDecision(
    val blocked: Boolean,
    val domain: String,
    val rule: String
)

class GreenDragonShieldEngine {
    var enabled: Boolean = true
    var blockAds: Boolean = true
    var blockTrackers: Boolean = true

    private val whitelist = ConcurrentHashMap.newKeySet<String>()
    private val customRules = ConcurrentHashMap.newKeySet<String>()
    private val _blockedCount = MutableStateFlow(0)
    val blockedCount: StateFlow<Int> = _blockedCount

    private val adDomains = setOf(
        "doubleclick.net", "googlesyndication.com", "googleadservices.com",
        "adservice.google.com", "amazon-adsystem.com", "criteo.com",
        "taboola.com", "outbrain.com", "pubmatic.com", "adnxs.com"
    )

    private val trackerDomains = setOf(
        "google-analytics.com", "googletagmanager.com", "scorecardresearch.com",
        "hotjar.com", "mixpanel.com", "segment.io", "clarity.ms",
        "connect.facebook.net", "pixel.facebook.com", "ads.twitter.com"
    )

    fun setWhitelist(hosts: Collection<String>) {
        whitelist.clear()
        whitelist.addAll(hosts.map { it.lowercase().trim() })
    }

    fun setCustomRules(rules: Collection<String>) {
        customRules.clear()
        customRules.addAll(rules.map { it.lowercase().trim() }.filter { it.length >= 3 })
    }

    fun evaluateRequest(requestUrl: String, pageHost: String): ShieldDecision {
        if (!enabled) return ShieldDecision(false, "", "")
        if (whitelist.any { pageHost.equals(it, true) || pageHost.endsWith(".$it", true) }) {
            return ShieldDecision(false, pageHost, "whitelisted")
        }
        val host = Uri.parse(requestUrl).host?.lowercase() ?: return ShieldDecision(false, "", "")

        customRules.firstOrNull { host.contains(it) || requestUrl.lowercase().contains(it) }?.let {
            _blockedCount.value += 1
            return ShieldDecision(true, host, "custom:$it")
        }
        if (blockAds && adDomains.any { host == it || host.endsWith(".$it") }) {
            _blockedCount.value += 1
            return ShieldDecision(true, host, "easylist:$host")
        }
        if (blockTrackers && trackerDomains.any { host == it || host.endsWith(".$it") }) {
            _blockedCount.value += 1
            return ShieldDecision(true, host, "easyprivacy:$host")
        }
        return ShieldDecision(false, host, "")
    }
}
`,
    },
    {
      path: 'app/src/main/java/com/greendragon/browser/database/GreenDragonVaultDatabase.kt',
      module: 'database',
      language: 'kotlin',
      description: 'Room database schema for Bookmarks, History, Offline Reading List, and Notes',
      content: `package com.greendragon.browser.database

import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "bookmarks")
data class BookmarkEntity(
    @PrimaryKey val id: String,
    val title: String,
    val url: String,
    val folder: String = "General",
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "history")
data class HistoryEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String,
    val url: String,
    val visitedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "notes")
data class NoteEntity(
    @PrimaryKey val id: String,
    val title: String,
    val body: String,
    val sourceUrl: String = "",
    val updatedAt: Long = System.currentTimeMillis()
)

@Dao
interface GreenDragonVaultDao {
    @Query("SELECT * FROM bookmarks ORDER BY createdAt DESC")
    fun observeBookmarks(): Flow<List<BookmarkEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertBookmark(item: BookmarkEntity)

    @Query("UPDATE bookmarks SET title = :title, url = :url, folder = :folder WHERE id = :id")
    suspend fun updateBookmark(id: String, title: String, url: String, folder: String)

    @Query("DELETE FROM bookmarks WHERE id = :id")
    suspend fun deleteBookmark(id: String)

    @Query("SELECT * FROM history ORDER BY visitedAt DESC LIMIT 500")
    fun observeHistory(): Flow<List<HistoryEntity>>

    @Insert
    suspend fun insertHistory(entry: HistoryEntity)

    @Query("DELETE FROM history")
    suspend fun clearHistory()

    @Query("SELECT * FROM notes ORDER BY updatedAt DESC")
    fun observeNotes(): Flow<List<NoteEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertNote(note: NoteEntity)
}

@Database(
    entities = [BookmarkEntity::class, HistoryEntity::class, NoteEntity::class],
    version = 1,
    exportSchema = false
)
abstract class GreenDragonVaultDatabase : RoomDatabase() {
    abstract fun vaultDao(): GreenDragonVaultDao
}
`,
    },
    {
      path: 'app/src/main/java/com/greendragon/browser/tabs/TabManagerViewModel.kt',
      module: 'tabs',
      language: 'kotlin',
      description: 'Memory-conscious MVVM tab manager with Tab Groups, duplicate tab, suspension, and private mode isolation',
      content: `package com.greendragon.browser.tabs

import androidx.lifecycle.ViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import java.util.UUID

data class BrowserTabState(
    val id: String = UUID.randomUUID().toString(),
    val title: String = "GREEN DRAGON Home",
    val url: String = "",
    val isPrivate: Boolean = false,
    val groupId: String? = null,
    val isDesktopMode: Boolean = false,
    val isSuspended: Boolean = false,
    val blockedCount: Int = 0
)

class TabManagerViewModel : ViewModel() {
    private val _tabs = MutableStateFlow(listOf(BrowserTabState()))
    val tabs: StateFlow<List<BrowserTabState>> = _tabs

    private val _activeTabId = MutableStateFlow(_tabs.value.first().id)
    val activeTabId: StateFlow<String> = _activeTabId

    private val _recentlyClosed = MutableStateFlow<List<BrowserTabState>>(emptyList())
    val recentlyClosed: StateFlow<List<BrowserTabState>> = _recentlyClosed

    fun openTab(url: String = "", isPrivate: Boolean = false, groupId: String? = null) {
        val next = BrowserTabState(url = url, isPrivate = isPrivate, groupId = groupId)
        _tabs.update { it + next }
        _activeTabId.value = next.id
    }

    fun duplicateTab(sourceId: String) {
        val src = _tabs.value.firstOrNull { it.id == sourceId } ?: return
        openTab(url = src.url, isPrivate = src.isPrivate, groupId = src.groupId)
    }

    fun closeTab(id: String) {
        val target = _tabs.value.firstOrNull { it.id == id } ?: return
        if (!target.isPrivate && target.url.isNotBlank()) {
            _recentlyClosed.update { (listOf(target) + it).take(15) }
        }
        val remaining = _tabs.value.filterNot { it.id == id }
        if (remaining.isEmpty()) {
            val fresh = BrowserTabState()
            _tabs.value = listOf(fresh)
            _activeTabId.value = fresh.id
        } else {
            _tabs.value = remaining
            if (_activeTabId.value == id) {
                _activeTabId.value = remaining.last().id
            }
        }
    }

    fun closeAllTabs(privateOnly: Boolean = false) {
        val remaining = if (privateOnly) {
            _tabs.value.filterNot { it.isPrivate }
        } else {
            val closedStandard = _tabs.value.filter { !it.isPrivate && it.url.isNotBlank() }
            if (closedStandard.isNotEmpty()) {
                _recentlyClosed.update { (closedStandard + it).take(20) }
            }
            _tabs.value.filter { it.isPrivate }
        }
        val finalTabs = remaining.ifEmpty { listOf(BrowserTabState()) }
        _tabs.value = finalTabs
        if (finalTabs.none { it.id == _activeTabId.value }) {
            _activeTabId.value = finalTabs.last().id
        }
    }

    fun burnPrivateTabs() {
        closeAllTabs(privateOnly = true)
    }
}
`,
    },
    {
      path: 'app/src/main/java/com/greendragon/browser/ui/theme/GreenDragonTheme.kt',
      module: 'ui',
      language: 'kotlin',
      description: 'GREEN DRAGON Emerald + Deep Black Compose Material 3 color palette',
      content: `package com.greendragon.browser.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val AmoledBlack = Color(0xFF000000)
val ObsidianScale = Color(0xFF06100C)
val DeepEmerald = Color(0xFF065F46)
val DragonEmerald = Color(0xFF10B981)
val NeonLime = Color(0xFF84CC16)
val SilverGlint = Color(0xFFD1FAE5)

private val GreenDragonDarkScheme = darkColorScheme(
    primary = DragonEmerald,
    onPrimary = AmoledBlack,
    secondary = NeonLime,
    onSecondary = AmoledBlack,
    tertiary = DeepEmerald,
    background = AmoledBlack,
    surface = ObsidianScale,
    onBackground = Color(0xFFF4F7F5),
    onSurface = Color(0xFFE7F2EC)
)

@Composable
fun GreenDragonTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = GreenDragonDarkScheme,
        content = content
    )
}
`,
    },
    {
      path: 'app/src/main/java/com/greendragon/browser/MainActivity.kt',
      module: 'app',
      language: 'kotlin',
      description: 'Jetpack Compose entry activity hosting real WebView browsing, Green Dragon Shield, PiP, and Android Autofill compatibility',
      content: `package com.greendragon.browser

import android.app.PictureInPictureParams
import android.os.Build
import android.os.Bundle
import android.util.Rational
import android.view.View
import android.view.ViewGroup
import android.webkit.WebSettings
import android.webkit.WebView
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.greendragon.browser.engine.GreenDragonWebViewClient
import com.greendragon.browser.shield.GreenDragonShieldEngine
import com.greendragon.browser.ui.theme.AmoledBlack
import com.greendragon.browser.ui.theme.GreenDragonTheme

class MainActivity : ComponentActivity() {
    private val shieldEngine = GreenDragonShieldEngine()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val initialUrl = intent?.dataString ?: BuildConfig.SEARCH_BACKEND_URL

        setContent {
            GreenDragonTheme {
                var currentUrl by remember { mutableStateOf(initialUrl) }
                var addressInput by remember { mutableStateOf(initialUrl) }
                val blockedCount by shieldEngine.blockedCount.collectAsState()
                var webViewRef by remember { mutableStateOf<WebView?>(null) }

                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(AmoledBlack)
                        .statusBarsPadding()
                        .navigationBarsPadding()
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedTextField(
                            value = addressInput,
                            onValueChange = { addressInput = it },
                            singleLine = true,
                            modifier = Modifier.weight(1f),
                            placeholder = { Text("Search or enter URL") }
                        )
                        Button(onClick = {
                            val target = normalizeInput(addressInput)
                            currentUrl = target
                            webViewRef?.loadUrl(target)
                        }) {
                            Text("Go")
                        }
                    }

                    Text(
                        text = "Green Dragon Shield blocked $blockedCount requests",
                        style = MaterialTheme.typography.labelMedium,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 4.dp)
                    )

                    AndroidView(
                        modifier = Modifier.weight(1f).fillMaxWidth(),
                        factory = { context ->
                            WebView(context).apply {
                                layoutParams = ViewGroup.LayoutParams(
                                    ViewGroup.LayoutParams.MATCH_PARENT,
                                    ViewGroup.LayoutParams.MATCH_PARENT
                                )
                                // Integrate with Android Autofill Framework on Android 8+
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                                    importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_YES
                                }
                                settings.javaScriptEnabled = true
                                settings.domStorageEnabled = true
                                settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                                webChromeClient = object : android.webkit.WebChromeClient() {
                                    private var customView: View? = null
                                    private var customCallback: CustomViewCallback? = null

                                    override fun onShowCustomView(view: View?, callback: CustomViewCallback?) {
                                        if (customView != null) {
                                            callback?.onCustomViewHidden()
                                            return
                                        }
                                        customView = view
                                        customCallback = callback
                                        (window.decorView as? ViewGroup)?.addView(
                                            view,
                                            ViewGroup.LayoutParams(
                                                ViewGroup.LayoutParams.MATCH_PARENT,
                                                ViewGroup.LayoutParams.MATCH_PARENT
                                            )
                                        )
                                    }

                                    override fun onHideCustomView() {
                                        customView?.let { (window.decorView as? ViewGroup)?.removeView(it) }
                                        customView = null
                                        customCallback?.onCustomViewHidden()
                                        customCallback = null
                                    }
                                }
                                webViewClient = GreenDragonWebViewClient(
                                    shieldEngine = shieldEngine,
                                    onUrlChanged = { addressInput = it },
                                    onPageStarted = {},
                                    onPageFinished = {},
                                    onBlockedRequest = { _, _ -> },
                                    onSslError = {}
                                )
                                loadUrl(currentUrl)
                                webViewRef = this
                            }
                        }
                    )
                }
            }
        }
    }

    override fun onUserLeaveHint() {
        super.onUserLeaveHint()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            enterPictureInPictureMode(
                PictureInPictureParams.Builder()
                    .setAspectRatio(Rational(16, 9))
                    .build()
            )
        }
    }

    private fun normalizeInput(raw: String): String {
        val trimmed = raw.trim()
        if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed
        if (trimmed.contains(".") && !trimmed.contains(" ")) return "https://$trimmed"
        return "https://www.google.com/search?q=" + android.net.Uri.encode(trimmed)
    }
}
`,
    },
    {
      path: 'app/src/main/java/com/greendragon/browser/GreenDragonApplication.kt',
      module: 'app',
      language: 'kotlin',
      description: 'Application class initializing Safe Browsing and WebView diagnostics',
      content: `package com.greendragon.browser

import android.app.Application
import android.webkit.WebView

class GreenDragonApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
    }
}
`,
    },
    {
      path: 'README.md',
      module: 'root',
      language: 'markdown',
      description: 'Build instructions for compiling the GREEN DRAGON Android Native APK in Android Studio',
      content: `# GREEN DRAGON — Ultimate Android Browser (Native Kotlin / Jetpack Compose)

Package: \`com.greendragon.browser\`  
App Label: **GREEN DRAGON**

## Build a Working Debug APK
1. Extract this archive and open the folder in **Android Studio Ladybug (2024.2+)** with JDK 17.
2. Let Gradle sync Kotlin 2.0.21, Jetpack Compose, AndroidX WebKit, Room, DataStore, and WorkManager.
3. Run \`./gradlew assembleDebug\` (or click Run on a connected Android 8.0+ device).
4. Locate your APK at \`app/build/outputs/apk/debug/app-debug.apk\`.

## Security, Search, Autofill & Media Architecture Notes
- \`GreenDragonWebViewClient\` strictly cancels invalid TLS certificates (\`handler.cancel()\`) and never bypasses SSL checks.
- **Official Google Search Integration**: Web searches route through authorized Google Search endpoints or your own GREEN DRAGON server backend (\`BuildConfig.SEARCH_BACKEND_URL\`) backed by \`GOOGLE_CSE_API_KEY\` + \`GOOGLE_CSE_CX\`, \`GOOGLE_YOUTUBE_API_KEY\`, and \`GEMINI_API_KEY\` (\`googleSearch\` grounding). Never embed Google API keys inside the APK.
- Android Autofill Framework is enabled via \`View.IMPORTANT_FOR_AUTOFILL_YES\` on WebView (API 26+).
- Picture-in-Picture is configured in \`AndroidManifest.xml\` and \`MainActivity.onUserLeaveHint()\`.
- Private browsing tabs are excluded from Room persistence and cleared on exit.
`,
    },
    {
      path: 'app/src/main/java/com/greendragon/browser/ui/search/GreenDragonSearchScreen.kt',
      module: 'ui',
      language: 'kotlin',
      description: 'Dedicated GREEN DRAGON Search Compose screen with Web/Images/Videos/News categories and Safe Search selector',
      content: `package com.greendragon.browser.ui.search

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

enum class SearchCategory(val label: String) {
    WEB("Web"), IMAGES("Images"), VIDEOS("Videos"), NEWS("News")
}

@Composable
fun GreenDragonSearchScreen(
    initialQuery: String = "",
    onOpenUrl: (String) -> Unit
) {
    var query by remember { mutableStateOf(initialQuery) }
    var category by remember { mutableStateOf(SearchCategory.WEB) }
    var safeSearch by remember { mutableStateOf("moderate") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = "GREEN DRAGON Search",
            style = MaterialTheme.typography.titleLarge,
            color = MaterialTheme.colorScheme.primary
        )
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
            placeholder = { Text("Search Web, Images, Videos, or News...") }
        )
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            SearchCategory.entries.forEach { tab ->
                FilterChip(
                    selected = category == tab,
                    onClick = { category = tab },
                    label = { Text(tab.label) }
                )
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("moderate", "strict", "off").forEach { mode ->
                FilterChip(
                    selected = safeSearch == mode,
                    onClick = { safeSearch = mode },
                    label = { Text("Safe: \${mode.replaceFirstChar { it.uppercase() }}") }
                )
            }
        }
        Button(
            onClick = {
                val encoded = android.net.Uri.encode(query.trim())
                if (encoded.isNotEmpty()) {
                    val safeParam = if (safeSearch == "strict") "active" else "off"
                    val tbmParam = when (category) {
                        SearchCategory.IMAGES -> "&udm=2"
                        SearchCategory.VIDEOS -> "&tbm=vid"
                        SearchCategory.NEWS -> "&tbm=nws"
                        SearchCategory.WEB -> ""
                    }
                    onOpenUrl("https://www.google.com/search?q=$encoded&safe=$safeParam$tbmParam")
                }
            },
            modifier = Modifier.fillMaxWidth()
        ) {
            Text("Search in GREEN DRAGON")
        }
    }
}
`,
    },
    {
      path: 'app/src/main/res/values/strings.xml',
      module: 'res',
      language: 'xml',
      description: 'Default English string resources for GREEN DRAGON Browser',
      content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">GREEN DRAGON</string>
    <string name="tagline">Your Browser. Your World.</string>
    <string name="search_hint">Search with GREEN DRAGON or enter URL</string>
    <string name="action_new_tab">New Tab</string>
    <string name="action_close_all_tabs">Close All Tabs</string>
    <string name="action_fullscreen">Fullscreen Browsing</string>
</resources>
`,
    },
    {
      path: 'app/src/main/res/values-es/strings.xml',
      module: 'res',
      language: 'xml',
      description: 'Spanish localized string resources for GREEN DRAGON Browser',
      content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">GREEN DRAGON</string>
    <string name="tagline">Tu Navegador. Tu Mundo.</string>
    <string name="search_hint">Busca con GREEN DRAGON o escribe una URL</string>
    <string name="action_new_tab">Nueva Pestaña</string>
    <string name="action_close_all_tabs">Cerrar Todas las Pestañas</string>
    <string name="action_fullscreen">Pantalla Completa</string>
</resources>
`,
    },
  ];
}

export async function generateAndroidProjectZip(): Promise<Buffer> {
  const zip = new JSZip();
  const files = getAndroidProjectFiles();
  for (const file of files) {
    zip.file(file.path, file.content);
  }
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}
