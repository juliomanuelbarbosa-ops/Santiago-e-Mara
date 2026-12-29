export interface AndroidRepoFile {
  path: string;
  language: string;
  content: string;
}

export const ANDROID_REPO_FILES: AndroidRepoFile[] = [
  {
    path: 'README.md',
    language: 'markdown',
    content: `# As Aventuras de Santiago e Mara

[![Download Latest APK](https://img.shields.io/badge/Download-Latest%20APK-2E7D32?style=for-the-badge&logo=android&logoColor=white)](../../releases/latest)

An open-source, 100% free, zero-ad, offline-capable native Android 3D platforming adventure built with **Kotlin**, **Jetpack Compose (Material 3)**, and **SceneView (Google Filament)** — now featuring **Opus 3-stem dynamic audio**, **post-install downloadable biome packs**, and the historic Portuguese biome **Arcos de Valdevez**.

> **Install Without Android Studio:** Click **Download Latest APK** above to grab the prebuilt APK directly from GitHub Releases. If a release has not been published yet, open the **Actions** tab, select the latest **Build Android APK** workflow run, and download the \`app-debug-apk\` artifact.

## Sibling Mechanics & Worlds

- **Santiago:** Faster sprint speed (1.35x), extended Heroic Leap, and forward Turbo Dash (activates dynamic Action percussion stem).
- **Mara:** Tiny Crawl for low-clearance tunnels, mid-air High-Impact Stomp, and **Cool Shades Vision** (activates ethereal Perception synth stem and reveals hidden magenta bridges and secret Imagination Masks).
- **Six Imaginative Worlds:** The Great Living Room, The Endless Ball Pit, The Festive Sleigh Run, The Grand Garden, The Cobblestone Grand Prix, and **Arcos de Valdevez** (Rio Vez & Ponte Velha).
- **Accessibility First:** Auto-Jump Assist toggle, oversized touch targets, virtual drag joystick, and zero-penalty fall respawn.

## Low-Storage Opus Audio & Modular Biome Budget

| Package Tier | Components Included | Payload Target | Delivery Route |
| :--- | :--- | :--- | :--- |
| **Base APK** | Engine, Characters, Core Opus FX, Village Hub | 25.0 - 35.0 MB | Google Play / Sideload Base |
| **Biome: Arcos** | \`arcos_de_valdevez.glb\`, 3 Opus Music Stems, Local SFX | 5.5 - 7.2 MB | Play Asset Delivery / CDN Zip |
| **Biome: Peneda** | \`peneda_geres.glb\`, Mountain Ambience Stems | 6.0 - 8.5 MB | Play Asset Delivery / CDN Zip |
| **Biome: Castelo** | \`castelo_lindoso.glb\`, Stone Resonance Stems | 4.8 - 6.5 MB | Play Asset Delivery / CDN Zip |

## Free Offline Arcos de Valdevez 3D Map Pipeline

Generate \`arcos_de_valdevez.glb\` locally from free OpenStreetMap data without Google Maps API fees:

\`\`\`bash
python3 tools/osm/fetch_arcos_osm.py
blender --background --python tools/osm/build_arcos_blender.py
cp arcos_de_valdevez.glb app/src/main/assets/models/
\`\`\`

## Architecture & Folder Tree

\`\`\`text
AsAventurasDeSantiagoEMara/
├── .github/workflows/build-apk.yml
├── gradle/
│   ├── libs.versions.toml
│   └── wrapper/gradle-wrapper.properties
├── tools/osm/
│   ├── fetch_arcos_osm.py
│   └── build_arcos_blender.py
├── app/
│   ├── build.gradle.kts
│   ├── proguard-rules.pro
│   └── src/main/
│       ├── AndroidManifest.xml
│       ├── java/com/santiagomara/game/
│       │   ├── GameState.kt
│       │   ├── GameEngine.kt
│       │   ├── GameScreen.kt
│       │   ├── TouchControls.kt
│       │   ├── MainActivity.kt
│       │   ├── audio/SoundEffectPlayer.kt
│       │   ├── assets/AssetPackDownloader.kt
│       │   └── scene/ArcosMapNode.kt
│       └── res/values/
│           ├── colors.xml
│           ├── strings.xml
│           └── themes.xml
├── build.gradle.kts
├── settings.gradle.kts
├── LICENSE
└── README.md
\`\`\`
`,
  },
  {
    path: '.github/workflows/build-apk.yml',
    language: 'yaml',
    content: `name: Build Android APK

on:
  push:
    branches: [ main ]
  workflow_dispatch:

permissions:
  contents: write

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17 (Temurin)
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Set up Android SDK
        uses: android-actions/setup-android@v3

      - name: Set up Gradle & self-heal wrapper
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: 8.10.2

      - name: Ensure Gradle wrapper jar exists
        run: |
          if [ ! -f gradle/wrapper/gradle-wrapper.jar ]; then
            gradle wrapper --gradle-version 8.10.2
          fi
          chmod +x gradlew

      - name: Build Debug APK
        run: ./gradlew assembleDebug --stacktrace

      - name: Build Release APK (when signing secrets are configured)
        if: \${{ secrets.RELEASE_KEYSTORE_BASE64 != '' }}
        env:
          RELEASE_KEYSTORE_BASE64: \${{ secrets.RELEASE_KEYSTORE_BASE64 }}
          RELEASE_KEYSTORE_PASSWORD: \${{ secrets.RELEASE_KEYSTORE_PASSWORD }}
          RELEASE_KEY_ALIAS: \${{ secrets.RELEASE_KEY_ALIAS }}
          RELEASE_KEY_PASSWORD: \${{ secrets.RELEASE_KEY_PASSWORD }}
        run: |
          echo "$RELEASE_KEYSTORE_BASE64" | base64 --decode > app/release.keystore
          ./gradlew assembleRelease --stacktrace

      - name: Upload Debug APK Artifact
        uses: actions/upload-artifact@v4
        with:
          name: app-debug-apk
          path: app/build/outputs/apk/debug/*.apk

      - name: Publish Latest APK to GitHub Release
        uses: softprops/action-gh-release@v2
        with:
          tag_name: v1.1.\${{ github.run_number }}
          name: "As Aventuras de Santiago e Mara v1.1.\${{ github.run_number }}"
          files: |
            app/build/outputs/apk/debug/*.apk
            app/build/outputs/apk/release/*.apk
        continue-on-error: true
`,
  },
  {
    path: 'gradle/libs.versions.toml',
    language: 'toml',
    content: `[versions]
agp = "8.7.3"
kotlin = "2.0.21"
coreKtx = "1.15.0"
lifecycle = "2.8.7"
activityCompose = "1.9.3"
composeBom = "2024.12.01"
coroutines = "1.9.0"
sceneview = "2.2.1"

[libraries]
androidx-core-ktx = { group = "androidx.core", name = "core-ktx", version.ref = "coreKtx" }
androidx-lifecycle-runtime-ktx = { group = "androidx.lifecycle", name = "lifecycle-runtime-ktx", version.ref = "lifecycle" }
androidx-lifecycle-runtime-compose = { group = "androidx.lifecycle", name = "lifecycle-runtime-compose", version.ref = "lifecycle" }
androidx-lifecycle-viewmodel-compose = { group = "androidx.lifecycle", name = "lifecycle-viewmodel-compose", version.ref = "lifecycle" }
androidx-activity-compose = { group = "androidx.activity", name = "activity-compose", version.ref = "activityCompose" }
androidx-compose-bom = { group = "androidx.compose", name = "compose-bom", version.ref = "composeBom" }
androidx-ui = { group = "androidx.compose.ui", name = "ui" }
androidx-ui-graphics = { group = "androidx.compose.ui", name = "ui-graphics" }
androidx-ui-tooling = { group = "androidx.compose.ui", name = "ui-tooling" }
androidx-ui-tooling-preview = { group = "androidx.compose.ui", name = "ui-tooling-preview" }
androidx-material3 = { group = "androidx.compose.material3", name = "material3" }
androidx-material-icons-extended = { group = "androidx.compose.material", name = "material-icons-extended" }
kotlinx-coroutines-android = { group = "org.jetbrains.kotlinx", name = "kotlinx-coroutines-android", version.ref = "coroutines" }
sceneview = { group = "io.github.sceneview", name = "sceneview", version.ref = "sceneview" }

[plugins]
android-application = { id = "com.android.application", version.ref = "agp" }
kotlin-android = { id = "org.jetbrains.kotlin.android", version.ref = "kotlin" }
kotlin-compose = { id = "org.jetbrains.kotlin.plugin.compose", version.ref = "kotlin" }
`,
  },
  {
    path: 'settings.gradle.kts',
    language: 'kotlin',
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

rootProject.name = "AsAventurasDeSantiagoEMara"
include(":app")
`,
  },
  {
    path: 'build.gradle.kts',
    language: 'kotlin',
    content: `plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.kotlin.android) apply false
    alias(libs.plugins.kotlin.compose) apply false
}
`,
  },
  {
    path: 'gradle/wrapper/gradle-wrapper.properties',
    language: 'properties',
    content: `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.10.2-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`,
  },
  {
    path: 'app/build.gradle.kts',
    language: 'kotlin',
    content: `plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}

android {
    namespace = "com.santiagomara.game"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.santiagomara.game"
        minSdk = 26
        targetSdk = 35
        versionCode = 2
        versionName = "1.1.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        ndk {
            abiFilters.addAll(listOf("armeabi-v7a", "arm64-v8a", "x86_64"))
        }
    }

    signingConfigs {
        create("release") {
            val ksFile = file("release.keystore")
            if (ksFile.exists()) {
                storeFile = ksFile
                storePassword = System.getenv("RELEASE_KEYSTORE_PASSWORD") ?: ""
                keyAlias = System.getenv("RELEASE_KEY_ALIAS") ?: ""
                keyPassword = System.getenv("RELEASE_KEY_PASSWORD") ?: ""
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfig = if (file("release.keystore").exists()) {
                signingConfigs.getByName("release")
            } else {
                signingConfigs.getByName("debug")
            }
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
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
        jniLibs {
            useLegacyPackaging = false
        }
    }
}

dependencies {
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.activity-compose)
    implementation(libs.androidx.ui)
    implementation(libs.androidx.ui.graphics)
    implementation(libs.androidx.ui.tooling.preview)
    implementation(libs.androidx.material3)
    implementation(libs.androidx.material.icons.extended)
    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.sceneview)

    debugImplementation(libs.androidx.ui.tooling)
}
`,
  },
  {
    path: 'app/proguard-rules.pro',
    language: 'text',
    content: `# Keep SceneView & Google Filament native JNI entry points
-keep class com.google.android.filament.** { *; }
-keep class io.github.sceneview.** { *; }
-keep class dev.romainguy.kotlin.math.** { *; }

# Keep Kotlin Coroutines & metadata
-keepnames class kotlinx.coroutines.internal.MainDispatcherFactory {}
-keepnames class kotlinx.coroutines.CoroutineExceptionHandler {}
-keepclassmembers class kotlinx.coroutines.** {
    volatile <fields>;
}

# Preserve GameState, Audio, AssetPackDownloader, and SceneView map models
-keep class com.santiagomara.game.** { *; }
`,
  },
  {
    path: 'app/src/main/AndroidManifest.xml',
    language: 'xml',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-feature
        android:glEsVersion="0x00030000"
        android:required="true" />

    <!-- Optional: only used when player triggers post-install Biome Pack download -->
    <uses-permission android:name="android.permission.INTERNET" />

    <application
        android:allowBackup="true"
        android:hardwareAccelerated="true"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.SantiagoMara">
        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|screenLayout|keyboardHidden"
            android:exported="true"
            android:screenOrientation="sensorLandscape">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>

</manifest>
`,
  },
  {
    path: 'app/src/main/res/values/strings.xml',
    language: 'xml',
    content: `<resources>
    <string name="app_name">As Aventuras de Santiago e Mara</string>
</resources>
`,
  },
  {
    path: 'app/src/main/res/values/colors.xml',
    language: 'xml',
    content: `<resources>
    <color name="santiago_blue">#1D70D8</color>
    <color name="mara_pink">#E6397A</color>
    <color name="gold_accent">#F59E0B</color>
    <color name="rio_vez_blue">#1D7CA8</color>
    <color name="night_bg">#1B1826</color>
</resources>
`,
  },
  {
    path: 'app/src/main/res/values/themes.xml',
    language: 'xml',
    content: `<resources>
    <style name="Theme.SantiagoMara" parent="android:Theme.Material.NoActionBar.Fullscreen" />
</resources>
`,
  },
  {
    path: 'app/src/main/java/com/santiagomara/game/GameState.kt',
    language: 'kotlin',
    content: `package com.santiagomara.game

import kotlin.math.sqrt

enum class CharacterId {
    SANTIAGO,
    MARA
}

enum class Biome(
    val displayName: String,
    val floorColorHex: Long,
    val skyColorHex: Long,
    val description: String,
    val packId: String,
    val boundsRadius: Float = 25f,
    val checkpoint: Vec3 = Vec3(0f, 0.5f, 0f)
) {
    LIVING_ROOM("The Great Living Room", 0xFF8B5A2B, 0xFFE6D7B9, "Cushion mountains and carpet valleys", "living_room"),
    BALL_PIT("The Endless Ball Pit", 0xFF1E88E5, 0xFFFFF9C4, "Sea of colorful kinetic plastic spheres", "ball_pit"),
    SLEIGH_RUN("The Festive Sleigh Run", 0xFFE0E0E0, 0xFF80DEEA, "Frosted tracks and holiday obstacles", "sleigh_run"),
    GRAND_GARDEN("The Grand Garden", 0xFF388E3C, 0xFF81D4FA, "Lawn trails traversed via electric toy car", "grand_garden", 34f),
    COBBLESTONE_GP("The Cobblestone Grand Prix", 0xFF616161, 0xFFFFCC80, "Speed circuit through flagstone pathways", "cobblestone_gp", 34f),
    ARCOS_DE_VALDEVEZ(
        displayName = "Arcos de Valdevez",
        floorColorHex = 0xFF4B7438,
        skyColorHex = 0xFF9BD7F5,
        description = "Historic Minho village, granite Ponte Velha over Rio Vez, and sunlit plazas",
        packId = "arcos_de_valdevez",
        boundsRadius = 34f,
        checkpoint = Vec3(0f, 0.5f, 12.5f)
    )
}

data class Vec3(val x: Float = 0f, val y: Float = 0f, val z: Float = 0f) {
    operator fun plus(other: Vec3) = Vec3(x + other.x, y + other.y, z + other.z)
    operator fun minus(other: Vec3) = Vec3(x - other.x, y - other.y, z - other.z)
    operator fun times(scalar: Float) = Vec3(x * scalar, y * scalar, z * scalar)
    fun length(): Float = sqrt(x * x + y * y + z * z)
    fun normalized(): Vec3 {
        val len = length()
        return if (len > 0.0001f) Vec3(x / len, y / len, z / len) else Vec3()
    }
}

data class Collectible(
    val id: String,
    val position: Vec3,
    val collected: Boolean = false,
    val isMask: Boolean = false,
    val hiddenUntilShades: Boolean = false
)

data class Platform(
    val id: String,
    val position: Vec3,
    val size: Vec3,
    val hiddenUntilShades: Boolean = false
) {
    fun isAbovePlatform(point: Vec3, radius: Float = 0.4f): Boolean {
        val minX = position.x - size.x / 2f - radius
        val maxX = position.x + size.x / 2f + radius
        val minZ = position.z - size.z / 2f - radius
        val maxZ = position.z + size.z / 2f + radius
        return point.x in minX..maxX && point.z in minZ..maxZ
    }
}

data class GameState(
    val activeCharacter: CharacterId = CharacterId.SANTIAGO,
    val santiagoPos: Vec3 = Vec3(0f, 0.5f, 0f),
    val maraPos: Vec3 = Vec3(1.5f, 0.5f, 0f),
    val velocity: Vec3 = Vec3(0f, 0f, 0f),
    val isGrounded: Boolean = true,
    val currentBiome: Biome = Biome.LIVING_ROOM,
    val shadesVisionActive: Boolean = false,
    val dashTimer: Float = 0f,
    val stompActive: Boolean = false,
    val isCrawling: Boolean = false,
    val assistAutoJump: Boolean = true,
    val collectiblesScore: Int = 0,
    val imaginationMasksFound: Int = 0,
    val platforms: List<Platform> = emptyList(),
    val collectibles: List<Collectible> = emptyList(),
    // Appended immutable fields with safe defaults (v1.1 update)
    val activeBiomePackPath: String? = null,
    val actionStemIntensity: Float = 0f,
    val perceptionStemIntensity: Float = 0f
) {
    fun getActivePosition(): Vec3 = when (activeCharacter) {
        CharacterId.SANTIAGO -> santiagoPos
        CharacterId.MARA -> maraPos
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/santiagomara/game/audio/SoundEffectPlayer.kt',
    language: 'kotlin',
    content: `package com.santiagomara.game.audio

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.SoundPool
import java.io.File

enum class SfxType {
    JUMP,
    DASH,
    STOMP,
    PICKUP,
    MASK,
    SHADES
}

/**
 * Low-storage Opus SoundPool SFX player with dynamic playback-rate modulation (0.5f..2.0f)
 * to eliminate auditory fatigue without bundling duplicate audio variations.
 */
class SoundEffectPlayer(
    private val soundPool: SoundPool,
    private val soundMap: Map<Int, Int>
) {
    fun playModulated(soundId: Int, baseRate: Float = 1.0f, variance: Float = 0.08f) {
        val poolId = soundMap[soundId] ?: return
        val randomizedRate =
            (baseRate + ((Math.random().toFloat() * 2f - 1f) * variance)).coerceIn(0.5f, 2.0f)
        soundPool.play(poolId, 1.0f, 1.0f, 1, 0, randomizedRate)
    }

    fun release() {
        soundPool.release()
    }

    companion object {
        fun createFromPackOrAssets(context: Context, biomeDir: File? = null): SoundEffectPlayer {
            val attrs = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_GAME)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()
            val pool = SoundPool.Builder()
                .setMaxStreams(8)
                .setAudioAttributes(attrs)
                .build()

            val loadedMap = mutableMapOf<Int, Int>()
            val clipNames = mapOf(
                SfxType.JUMP.ordinal to "sfx_jump.ogg",
                SfxType.DASH.ordinal to "sfx_dash.ogg",
                SfxType.STOMP.ordinal to "sfx_stomp.ogg",
                SfxType.PICKUP.ordinal to "sfx_pickup.ogg"
            )

            clipNames.forEach { (key, fileName) ->
                val externalClip = biomeDir?.let { File(it, "audio/$fileName") }
                if (externalClip != null && externalClip.exists()) {
                    loadedMap[key] = pool.load(externalClip.absolutePath, 1)
                } else {
                    runCatching {
                        context.assets.openFd("audio/$fileName").use { afd ->
                            loadedMap[key] = pool.load(afd, 1)
                        }
                    }
                }
            }
            return SoundEffectPlayer(pool, loadedMap)
        }
    }
}

/**
 * Synchronized 3-stem Opus seamless background loop controller:
 * - Stem 0 (Base Bed): Acoustic rhythm & river/ambient soundscape
 * - Stem 1 (Action Overlay): Dynamic percussion unmuted during Santiago's Turbo Dash
 * - Stem 2 (Perception Overlay): Ethereal synth harmonics unmuted during Mara's Cool Shades Vision
 */
class StemAudioController(private val context: Context) {
    private var baseBedPlayer: MediaPlayer? = null
    private var actionOverlayPlayer: MediaPlayer? = null
    private var perceptionOverlayPlayer: MediaPlayer? = null

    fun startBiomeStems(biomeDir: File? = null) {
        release()
        baseBedPlayer = createLoopingStem(biomeDir, "stem0_base.ogg", 0.65f)
        actionOverlayPlayer = createLoopingStem(biomeDir, "stem1_action.ogg", 0f)
        perceptionOverlayPlayer = createLoopingStem(biomeDir, "stem2_perception.ogg", 0f)
        baseBedPlayer?.start()
        actionOverlayPlayer?.start()
        perceptionOverlayPlayer?.start()
    }

    fun updateStemMix(actionIntensity: Float, perceptionIntensity: Float) {
        val actionVol = actionIntensity.coerceIn(0f, 1f) * 0.75f
        val shadesVol = perceptionIntensity.coerceIn(0f, 1f) * 0.7f
        actionOverlayPlayer?.setVolume(actionVol, actionVol)
        perceptionOverlayPlayer?.setVolume(shadesVol, shadesVol)
    }

    fun pause() {
        baseBedPlayer?.pause()
        actionOverlayPlayer?.pause()
        perceptionOverlayPlayer?.pause()
    }

    fun resume() {
        baseBedPlayer?.start()
        actionOverlayPlayer?.start()
        perceptionOverlayPlayer?.start()
    }

    fun release() {
        listOf(baseBedPlayer, actionOverlayPlayer, perceptionOverlayPlayer).forEach { player ->
            runCatching {
                player?.stop()
                player?.release()
            }
        }
        baseBedPlayer = null
        actionOverlayPlayer = null
        perceptionOverlayPlayer = null
    }

    private fun createLoopingStem(biomeDir: File?, fileName: String, initialVol: Float): MediaPlayer? {
        return runCatching {
            val mp = MediaPlayer().apply {
                setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_GAME)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build()
                )
                isLooping = true
                setVolume(initialVol, initialVol)
            }
            val externalFile = biomeDir?.let { File(it, "audio/$fileName") }
            if (externalFile != null && externalFile.exists()) {
                mp.setDataSource(externalFile.absolutePath)
            } else {
                context.assets.openFd("audio/$fileName").use { afd ->
                    mp.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length)
                }
            }
            mp.prepare()
            mp
        }.getOrNull()
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/santiagomara/game/assets/AssetPackDownloader.kt',
    language: 'kotlin',
    content: `package com.santiagomara.game.assets

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withContext
import java.io.BufferedInputStream
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.zip.ZipInputStream

sealed class DownloadState {
    data object Idle : DownloadState()
    data class Progress(val percent: Float) : DownloadState()
    data object Extracting : DownloadState()
    data object Ready : DownloadState()
    data class Error(val message: String) : DownloadState()
}

class AssetPackDownloader(private val context: Context) {

    private val _downloadState = MutableStateFlow<DownloadState>(DownloadState.Idle)
    val downloadState: StateFlow<DownloadState> = _downloadState.asStateFlow()

    fun getBiomeFolder(biomeId: String): File {
        return File(context.filesDir, "biomes/$biomeId")
    }

    fun isBiomeInstalled(biomeId: String): Boolean {
        val folder = getBiomeFolder(biomeId)
        return folder.exists() && (folder.list()?.isNotEmpty() == true)
    }

    suspend fun fetchBiomePack(biomeId: String, urlString: String) = withContext(Dispatchers.IO) {
        if (isBiomeInstalled(biomeId)) {
            _downloadState.value = DownloadState.Ready
            return@withContext
        }

        val targetDir = getBiomeFolder(biomeId)
        val tempZip = File(context.cacheDir, "$biomeId.temp.zip")

        try {
            _downloadState.value = DownloadState.Progress(0f)
            val connection = URL(urlString).openConnection() as HttpURLConnection
            connection.connectTimeout = 15000
            connection.readTimeout = 30000
            connection.connect()

            if (connection.responseCode != HttpURLConnection.HTTP_OK) {
                _downloadState.value = DownloadState.Error("Server returned \${connection.responseCode}")
                return@withContext
            }

            val fileLength = connection.contentLength
            BufferedInputStream(connection.inputStream).use { inputStream ->
                FileOutputStream(tempZip).use { outputStream ->
                    val buffer = ByteArray(8192)
                    var totalRead = 0L
                    var count: Int
                    while (inputStream.read(buffer).also { count = it } != -1) {
                        outputStream.write(buffer, 0, count)
                        totalRead += count
                        if (fileLength > 0) {
                            val progress = (totalRead.toFloat() / fileLength.toFloat()).coerceIn(0f, 1f)
                            _downloadState.value = DownloadState.Progress(progress)
                        }
                    }
                    outputStream.flush()
                }
            }
            connection.disconnect()

            _downloadState.value = DownloadState.Extracting
            unzipArchive(tempZip, targetDir)
            tempZip.delete()

            _downloadState.value = DownloadState.Ready
        } catch (e: Exception) {
            if (tempZip.exists()) tempZip.delete()
            _downloadState.value = DownloadState.Error(e.localizedMessage ?: "Download failed")
        }
    }

    private fun unzipArchive(zipFile: File, destDirectory: File) {
        if (!destDirectory.exists()) destDirectory.mkdirs()
        val destCanonical = destDirectory.canonicalPath
        ZipInputStream(zipFile.inputStream().buffered()).use { zis ->
            var entry = zis.nextEntry
            while (entry != null) {
                val newFile = File(destDirectory, entry.name)
                if (!newFile.canonicalPath.startsWith(destCanonical + File.separator)) {
                    throw SecurityException("Zip Path Traversal detected")
                }
                if (entry.isDirectory) {
                    newFile.mkdirs()
                } else {
                    newFile.parentFile?.mkdirs()
                    FileOutputStream(newFile).use { fos -> zis.copyTo(fos) }
                }
                zis.closeEntry()
                entry = zis.nextEntry
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/santiagomara/game/scene/ArcosMapNode.kt',
    language: 'kotlin',
    content: `package com.santiagomara.game.scene

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import io.github.sceneview.Scene
import io.github.sceneview.math.Position
import io.github.sceneview.math.Rotation
import io.github.sceneview.math.Scale
import io.github.sceneview.node.CameraNode
import io.github.sceneview.node.ModelNode
import io.github.sceneview.node.Node
import io.github.sceneview.rememberEngine
import io.github.sceneview.rememberModelLoader
import java.io.File

/**
 * Composable SceneView node for the historic Arcos de Valdevez biome.
 * Loads standalone glTF/GLB dynamically from internal storage (context.filesDir/biomes/arcos_de_valdevez/)
 * and falls back safely to packaged APK assets/models/arcos_de_valdevez.glb, cleaning up Filament
 * resources on unmount via DisposableEffect.
 */
@Composable
fun ArcosDeValdevezMap(
    cameraNode: CameraNode,
    overlayNodes: List<Node> = emptyList(),
    biomeFolderOverride: File? = null,
    modifier: Modifier = Modifier
) {
    val engine = rememberEngine()
    val modelLoader = rememberModelLoader(engine)

    val modelInstance = remember(biomeFolderOverride) {
        val externalFile = biomeFolderOverride
            ?.takeIf { it.exists() }
            ?.let { File(it, "arcos_de_valdevez.glb") }

        runCatching {
            if (externalFile != null && externalFile.exists()) {
                modelLoader.createModelInstance(externalFile)
            } else {
                modelLoader.createModelInstance("models/arcos_de_valdevez.glb")
            }
        }.getOrNull()
    }

    val mapNode = remember(modelInstance) {
        modelInstance?.let { instance ->
            ModelNode(
                modelInstance = instance,
                scaleToUnits = 1.0f
            ).apply {
                position = Position(x = 0f, y = 0f, z = 0f)
                rotation = Rotation(x = 0f, y = 0f, z = 0f)
                scale = Scale(1f)
            }
        }
    }

    DisposableEffect(mapNode) {
        onDispose {
            mapNode?.destroy()
        }
    }

    Scene(
        modifier = modifier.fillMaxSize(),
        engine = engine,
        cameraNode = cameraNode,
        childNodes = listOfNotNull(mapNode) + overlayNodes
    )
}
`,
  },
  {
    path: 'app/src/main/java/com/santiagomara/game/GameEngine.kt',
    language: 'kotlin',
    content: `package com.santiagomara.game

import com.santiagomara.game.audio.SfxType
import com.santiagomara.game.audio.SoundEffectPlayer
import com.santiagomara.game.audio.StemAudioController
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

class GameEngine(
    private val sfxPlayer: SoundEffectPlayer? = null,
    private val stemAudio: StemAudioController? = null
) {

    private val engineScope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private var loopJob: Job? = null

    private val _gameState = MutableStateFlow(GameState())
    val gameState: StateFlow<GameState> = _gameState.asStateFlow()

    @Volatile
    private var inputDirection = Vec3(0f, 0f, 0f)

    companion object {
        private const val GRAVITY = -19.6f
        private const val BASE_MOVE_SPEED = 6.0f
        private const val SANTIAGO_SPEED_BONUS = 1.35f
        private const val MARA_CRAWL_SPEED_SCALE = 0.5f
        private const val JUMP_VELOCITY = 8.5f
        private const val DASH_SPEED = 18.0f
        private const val STOMP_DOWN_VELOCITY = -22.0f
        private const val FIXED_DELTA_TIME = 0.016f
    }

    init {
        loadBiome(_gameState.value.currentBiome)
        startLoop()
    }

    fun startLoop() {
        if (loopJob?.isActive == true) return
        loopJob = engineScope.launch {
            while (isActive) {
                updatePhysics(FIXED_DELTA_TIME)
                delay((FIXED_DELTA_TIME * 1000).toLong())
            }
        }
    }

    fun stopLoop() {
        loopJob?.cancel()
    }

    fun setInputVector(x: Float, z: Float) {
        val raw = Vec3(x, 0f, z)
        inputDirection = if (raw.length() > 1f) raw.normalized() else raw
    }

    fun triggerJump() {
        _gameState.update { state ->
            if (state.isGrounded) {
                sfxPlayer?.playModulated(SfxType.JUMP.ordinal, baseRate = 1.0f, variance = 0.08f)
                val jumpImpulse =
                    if (state.activeCharacter == CharacterId.SANTIAGO) JUMP_VELOCITY * 1.1f else JUMP_VELOCITY
                state.copy(
                    velocity = state.velocity.copy(y = jumpImpulse),
                    isGrounded = false
                )
            } else state
        }
    }

    fun triggerSpecialAbility() {
        _gameState.update { state ->
            when (state.activeCharacter) {
                CharacterId.SANTIAGO -> {
                    if (state.dashTimer <= 0f) {
                        sfxPlayer?.playModulated(SfxType.DASH.ordinal, baseRate = 1.05f, variance = 0.06f)
                        state.copy(dashTimer = 0.35f, actionStemIntensity = 1.0f)
                    } else state
                }
                CharacterId.MARA -> {
                    if (state.isGrounded) {
                        val nextShades = !state.shadesVisionActive
                        state.copy(
                            shadesVisionActive = nextShades,
                            perceptionStemIntensity = if (nextShades) 1.0f else 0f
                        )
                    } else {
                        sfxPlayer?.playModulated(SfxType.STOMP.ordinal, baseRate = 0.92f, variance = 0.05f)
                        state.copy(
                            stompActive = true,
                            velocity = state.velocity.copy(y = STOMP_DOWN_VELOCITY)
                        )
                    }
                }
            }
        }
    }

    fun toggleCrawl() {
        _gameState.update { state ->
            if (state.activeCharacter == CharacterId.MARA && state.isGrounded) {
                state.copy(isCrawling = !state.isCrawling)
            } else state
        }
    }

    fun swapCharacter() {
        _gameState.update { state ->
            val nextChar = if (state.activeCharacter == CharacterId.SANTIAGO) {
                CharacterId.MARA
            } else {
                CharacterId.SANTIAGO
            }
            state.copy(
                activeCharacter = nextChar,
                shadesVisionActive = false,
                isCrawling = false,
                dashTimer = 0f,
                stompActive = false,
                actionStemIntensity = 0f,
                perceptionStemIntensity = 0f
            )
        }
    }

    fun nextBiome() {
        val biomes = Biome.entries
        val nextIndex = (_gameState.value.currentBiome.ordinal + 1) % biomes.size
        loadBiome(biomes[nextIndex])
    }

    fun toggleAutoJumpAssist() {
        _gameState.update { it.copy(assistAutoJump = !it.assistAutoJump) }
    }

    private fun loadBiome(biome: Biome) {
        val platforms = mutableListOf<Platform>()
        val collectibles = mutableListOf<Collectible>()
        platforms.add(Platform("floor_main", Vec3(0f, -0.5f, 0f), Vec3(68f, 1f, 68f)))

        when (biome) {
            Biome.LIVING_ROOM -> {
                platforms.add(Platform("sofa_seat", Vec3(0f, 1.0f, -8f), Vec3(12f, 2f, 5f)))
                platforms.add(Platform("sofa_back", Vec3(0f, 2.5f, -10f), Vec3(12f, 3f, 1.5f)))
                platforms.add(Platform("cushion_1", Vec3(-4f, 1.5f, -4f), Vec3(2.5f, 1f, 2.5f)))
                platforms.add(Platform("cushion_2", Vec3(4f, 2.2f, -4f), Vec3(2.5f, 1f, 2.5f)))
                platforms.add(Platform("shades_bridge", Vec3(0f, 2.2f, -4f), Vec3(5.5f, 0.4f, 1.8f), hiddenUntilShades = true))
                collectibles.add(Collectible("part_1", Vec3(-4f, 2.5f, -4f)))
                collectibles.add(Collectible("part_2", Vec3(4f, 3.2f, -4f)))
                collectibles.add(Collectible("mask_living_room", Vec3(0f, 3.5f, -4f), isMask = true, hiddenUntilShades = true))
            }
            Biome.BALL_PIT -> {
                for (i in -3..3) {
                    val zOffset = i * 4.0f
                    platforms.add(Platform("pit_pad_$i", Vec3(if (i % 2 == 0) -2f else 2f, 1.0f, -zOffset), Vec3(2.5f, 0.5f, 2.5f)))
                    collectibles.add(Collectible("pit_coin_$i", Vec3(if (i % 2 == 0) -2f else 2f, 2.0f, -zOffset)))
                }
                platforms.add(Platform("pit_secret_bridge", Vec3(0f, 1.8f, -6f), Vec3(3f, 0.4f, 10f), hiddenUntilShades = true))
                collectibles.add(Collectible("mask_ball_pit", Vec3(0f, 2.8f, -6f), isMask = true, hiddenUntilShades = true))
            }
            Biome.SLEIGH_RUN -> {
                platforms.add(Platform("ramp_1", Vec3(0f, 3.0f, -5f), Vec3(6f, 0.6f, 5f)))
                platforms.add(Platform("ramp_2", Vec3(2f, 2.0f, -12f), Vec3(5f, 0.6f, 5f)))
                platforms.add(Platform("ramp_3", Vec3(-2f, 1.0f, -19f), Vec3(5f, 0.6f, 5f)))
                collectibles.add(Collectible("sleigh_bell", Vec3(0f, 4.0f, -5f)))
                collectibles.add(Collectible("mask_sleigh", Vec3(-2f, 2.0f, -19f), isMask = true))
            }
            Biome.GRAND_GARDEN -> {
                platforms.add(Platform("garden_slab_1", Vec3(-6f, 0.8f, -6f), Vec3(4f, 0.8f, 4f)))
                platforms.add(Platform("garden_slab_2", Vec3(6f, 1.4f, -12f), Vec3(4f, 0.8f, 4f)))
                platforms.add(Platform("garden_bridge", Vec3(0f, 2.0f, -9f), Vec3(8f, 0.4f, 2f), hiddenUntilShades = true))
                collectibles.add(Collectible("gear_toy", Vec3(-6f, 1.8f, -6f)))
                collectibles.add(Collectible("mask_garden", Vec3(0f, 3.0f, -9f), isMask = true, hiddenUntilShades = true))
            }
            Biome.COBBLESTONE_GP -> {
                platforms.add(Platform("gp_tower", Vec3(0f, 2.5f, -15f), Vec3(4f, 5f, 4f)))
                collectibles.add(Collectible("gp_trophy", Vec3(0f, 5.5f, -15f), isMask = true))
            }
            Biome.ARCOS_DE_VALDEVEZ -> {
                platforms.add(Platform("ponte_velha_span", Vec3(0f, 0.92f, -2.5f), Vec3(5.8f, 0.9f, 8.6f)))
                platforms.add(Platform("lapa_terrace_west", Vec3(-8.2f, 0.85f, -13.5f), Vec3(5.4f, 1.7f, 5.0f)))
                platforms.add(Platform("lapa_terrace_east", Vec3(8.2f, 1.25f, -13.5f), Vec3(5.4f, 2.5f, 5.0f)))
                platforms.add(Platform("vez_shades_bridge", Vec3(8.2f, 2.45f, -5.2f), Vec3(3.4f, 0.36f, 11.8f), hiddenUntilShades = true))
                collectibles.add(Collectible("arcos_keystone", Vec3(0f, 2.15f, -2.5f)))
                collectibles.add(Collectible("arcos_waterwheel", Vec3(-8.2f, 2.45f, -13.5f)))
                collectibles.add(Collectible("mask_arcos", Vec3(8.2f, 3.55f, -2.5f), isMask = true, hiddenUntilShades = true))
            }
        }

        val spawn = biome.checkpoint
        _gameState.update {
            it.copy(
                currentBiome = biome,
                santiagoPos = spawn,
                maraPos = Vec3(spawn.x + 1.5f, spawn.y, spawn.z),
                velocity = Vec3(0f, 0f, 0f),
                platforms = platforms,
                collectibles = collectibles,
                shadesVisionActive = false,
                dashTimer = 0f,
                stompActive = false,
                isCrawling = false,
                actionStemIntensity = 0f,
                perceptionStemIntensity = 0f
            )
        }
    }

    private fun updatePhysics(dt: Float) {
        _gameState.update { state ->
            val isSantiago = state.activeCharacter == CharacterId.SANTIAGO
            val currentPos = state.getActivePosition()

            val updatedDashTimer = (state.dashTimer - dt).coerceAtLeast(0f)
            val baseSpeed = if (isSantiago) BASE_MOVE_SPEED * SANTIAGO_SPEED_BONUS else {
                if (state.isCrawling) BASE_MOVE_SPEED * MARA_CRAWL_SPEED_SCALE else BASE_MOVE_SPEED
            }
            val speed = if (updatedDashTimer > 0f) DASH_SPEED else baseSpeed
            val horizontalVelX = inputDirection.x * speed
            val horizontalVelZ = inputDirection.z * speed

            var vy = state.velocity.y + (GRAVITY * dt)
            if (state.stompActive) vy = STOMP_DOWN_VELOCITY

            var nextPos = Vec3(
                currentPos.x + horizontalVelX * dt,
                currentPos.y + vy * dt,
                currentPos.z + horizontalVelZ * dt
            )

            var grounded = false
            val groundElevation = 0.0f
            val activePlatforms = state.platforms.filter { !it.hiddenUntilShades || state.shadesVisionActive }

            for (platform in activePlatforms) {
                val platformTop = platform.position.y + platform.size.y / 2f
                if (platform.isAbovePlatform(nextPos)) {
                    if (currentPos.y >= platformTop - 0.2f && nextPos.y <= platformTop) {
                        nextPos = nextPos.copy(y = platformTop)
                        vy = 0f
                        grounded = true
                        break
                    }
                }
            }

            if (nextPos.y <= groundElevation) {
                nextPos = nextPos.copy(y = groundElevation)
                vy = 0f
                grounded = true
            }

            var appliedVelocityY = vy
            if (state.assistAutoJump && grounded && inputDirection.length() > 0.8f) {
                val forwardCheck = nextPos + (inputDirection.normalized() * 0.8f)
                val isSupportedAhead = activePlatforms.any { it.isAbovePlatform(forwardCheck) } || forwardCheck.y <= groundElevation
                if (!isSupportedAhead) {
                    appliedVelocityY = JUMP_VELOCITY * 0.9f
                    grounded = false
                }
            }

            val updatedStomp = if (grounded && state.stompActive) false else state.stompActive

            if (nextPos.y < -10.0f) {
                nextPos = state.currentBiome.checkpoint
                appliedVelocityY = 0f
                grounded = true
            }

            var scoreIncrement = 0
            var maskIncrement = 0
            val updatedCollectibles = state.collectibles.map { item ->
                if (!item.collected && (!item.hiddenUntilShades || state.shadesVisionActive)) {
                    val distance = (nextPos - item.position).length()
                    if (distance < 1.2f) {
                        sfxPlayer?.playModulated(SfxType.PICKUP.ordinal, baseRate = if (item.isMask) 1.2f else 1.0f)
                        if (item.isMask) maskIncrement++ else scoreIncrement++
                        item.copy(collected = true)
                    } else item
                } else item
            }

            val actionIntensity = if (updatedDashTimer > 0f) 1.0f else 0f
            val perceptionIntensity = if (state.shadesVisionActive) 1.0f else 0f
            stemAudio?.updateStemMix(actionIntensity, perceptionIntensity)

            state.copy(
                santiagoPos = if (isSantiago) nextPos else state.santiagoPos,
                maraPos = if (!isSantiago) nextPos else state.maraPos,
                velocity = Vec3(horizontalVelX, appliedVelocityY, horizontalVelZ),
                isGrounded = grounded,
                dashTimer = updatedDashTimer,
                stompActive = updatedStomp,
                collectiblesScore = state.collectiblesScore + scoreIncrement,
                imaginationMasksFound = state.imaginationMasksFound + maskIncrement,
                collectibles = updatedCollectibles,
                actionStemIntensity = actionIntensity,
                perceptionStemIntensity = perceptionIntensity
            )
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/santiagomara/game/TouchControls.kt',
    language: 'kotlin',
    content: `package com.santiagomara.game

import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.roundToInt
import kotlin.math.sqrt

@Composable
fun TouchControls(
    activeCharacter: CharacterId,
    isGrounded: Boolean,
    shadesActive: Boolean,
    isCrawling: Boolean,
    onMove: (Float, Float) -> Unit,
    onJump: () -> Unit,
    onSpecial: () -> Unit,
    onSwap: () -> Unit,
    onCrawl: () -> Unit,
    modifier: Modifier = Modifier
) {
    val maxRadiusPx = 140f
    var dragOffset by remember { mutableStateOf(Offset.Zero) }

    Box(modifier = modifier) {
        Box(
            modifier = Modifier
                .align(Alignment.BottomStart)
                .padding(start = 32.dp, bottom = 32.dp)
                .size(140.dp)
                .background(Color(0x33FFFFFF), CircleShape)
                .pointerInput(Unit) {
                    detectDragGestures(
                        onDragEnd = {
                            dragOffset = Offset.Zero
                            onMove(0f, 0f)
                        },
                        onDragCancel = {
                            dragOffset = Offset.Zero
                            onMove(0f, 0f)
                        },
                        onDrag = { change, dragAmount ->
                            change.consume()
                            val newOffset = dragOffset + dragAmount
                            val distance = sqrt(newOffset.x * newOffset.x + newOffset.y * newOffset.y)
                            dragOffset = if (distance > maxRadiusPx) {
                                Offset(
                                    (newOffset.x / distance) * maxRadiusPx,
                                    (newOffset.y / distance) * maxRadiusPx
                                )
                            } else {
                                newOffset
                            }
                            val normalizedX = (dragOffset.x / maxRadiusPx).coerceIn(-1f, 1f)
                            val normalizedZ = (dragOffset.y / maxRadiusPx).coerceIn(-1f, 1f)
                            onMove(normalizedX, normalizedZ)
                        }
                    )
                },
            contentAlignment = Alignment.Center
        ) {
            Box(
                modifier = Modifier
                    .offset { IntOffset(dragOffset.x.roundToInt(), dragOffset.y.roundToInt()) }
                    .size(54.dp)
                    .background(Color(0xBBFFFFFF), CircleShape)
            )
        }

        Column(
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(end = 28.dp, bottom = 28.dp),
            horizontalAlignment = Alignment.End
        ) {
            Row {
                if (activeCharacter == CharacterId.MARA) {
                    Button(
                        onClick = onCrawl,
                        shape = CircleShape,
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (isCrawling) Color(0xFF673AB7) else Color(0x99512DA8)
                        ),
                        modifier = Modifier.size(64.dp)
                    ) {
                        Text("CRAWL", fontSize = 10.sp, fontWeight = FontWeight.Bold)
                    }
                    Spacer(modifier = Modifier.width(12.dp))
                }

                Button(
                    onClick = onSwap,
                    shape = CircleShape,
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xCC00796B)),
                    modifier = Modifier.size(64.dp)
                ) {
                    Text("SWAP", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
            }

            Row(modifier = Modifier.padding(top = 12.dp)) {
                val (abilityLabel, abilityColor) = when (activeCharacter) {
                    CharacterId.SANTIAGO -> "DASH" to Color(0xFFF57C00)
                    CharacterId.MARA -> {
                        if (isGrounded) {
                            (if (shadesActive) "SHADES ON" else "SHADES") to Color(0xFF7B1FA2)
                        } else {
                            "STOMP" to Color(0xFFC2185B)
                        }
                    }
                }

                Button(
                    onClick = onSpecial,
                    shape = CircleShape,
                    colors = ButtonDefaults.buttonColors(containerColor = abilityColor),
                    modifier = Modifier.size(72.dp)
                ) {
                    Text(abilityLabel, fontSize = 10.sp, fontWeight = FontWeight.ExtraBold)
                }

                Spacer(modifier = Modifier.width(16.dp))

                Button(
                    onClick = onJump,
                    shape = CircleShape,
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1976D2)),
                    modifier = Modifier.size(72.dp)
                ) {
                    Text("JUMP", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/santiagomara/game/GameScreen.kt',
    language: 'kotlin',
    content: `package com.santiagomara.game

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.santiagomara.game.assets.AssetPackDownloader
import com.santiagomara.game.scene.ArcosDeValdevezMap
import io.github.sceneview.Scene
import io.github.sceneview.math.Position
import io.github.sceneview.node.CubeNode
import io.github.sceneview.node.SphereNode
import io.github.sceneview.rememberCameraNode
import io.github.sceneview.rememberEngine
import io.github.sceneview.rememberMaterialLoader

@Composable
fun GameScreen(
    gameEngine: GameEngine,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val state by gameEngine.gameState.collectAsStateWithLifecycle()
    val activePos = state.getActivePosition()

    val engine = rememberEngine()
    val materialLoader = rememberMaterialLoader(engine = engine)
    val packDownloader = remember(context) { AssetPackDownloader(context) }

    val cameraNode = rememberCameraNode(engine = engine).apply {
        position = Position(
            x = activePos.x,
            y = activePos.y + 4.5f,
            z = activePos.z + 8.5f
        )
        lookAt(Position(activePos.x, activePos.y + 1.0f, activePos.z))
    }

    val baseColor = if (state.shadesVisionActive) Color(0xFF3F51B5) else Color(state.currentBiome.floorColorHex)
    val santiagoColor = if (state.dashTimer > 0f) Color(0xFFFFEB3B) else Color(0xFF1E88E5)
    val maraColor = if (state.shadesVisionActive) Color(0xFFAB47BC) else Color(0xFFE91E63)
    val maraHeight = if (state.isCrawling) 0.6f else 1.1f

    val dynamicNodes = buildList {
        state.platforms.forEach { platform ->
            val isVisible = !platform.hiddenUntilShades || state.shadesVisionActive
            if (isVisible) {
                val platformColor = if (platform.hiddenUntilShades) Color(0xFFFF4081) else Color(0xFF8D6E63)
                add(
                    CubeNode(
                        engine = engine,
                        size = Position(platform.size.x, platform.size.y, platform.size.z),
                        center = Position(platform.position.x, platform.position.y, platform.position.z),
                        materialInstance = materialLoader.createColorInstance(platformColor)
                    )
                )
            }
        }
        state.collectibles.forEach { item ->
            if (!item.collected && (!item.hiddenUntilShades || state.shadesVisionActive)) {
                val color = if (item.isMask) Color(0xFFFFD700) else Color(0xFFFFB300)
                add(
                    SphereNode(
                        engine = engine,
                        radius = if (item.isMask) 0.5f else 0.3f,
                        materialInstance = materialLoader.createColorInstance(color)
                    ).apply {
                        position = Position(item.position.x, item.position.y, item.position.z)
                    }
                )
            }
        }
        add(
            CubeNode(
                engine = engine,
                size = Position(0.7f, 1.4f, 0.5f),
                center = Position(state.santiagoPos.x, state.santiagoPos.y + 0.7f, state.santiagoPos.z),
                materialInstance = materialLoader.createColorInstance(santiagoColor)
            )
        )
        add(
            CubeNode(
                engine = engine,
                size = Position(0.6f, maraHeight, 0.45f),
                center = Position(state.maraPos.x, state.maraPos.y + (maraHeight / 2f), state.maraPos.z),
                materialInstance = materialLoader.createColorInstance(maraColor)
            )
        )
    }

    Box(modifier = modifier.fillMaxSize()) {
        if (state.currentBiome == Biome.ARCOS_DE_VALDEVEZ) {
            val arcosFolder = remember(packDownloader) {
                packDownloader.getBiomeFolder(Biome.ARCOS_DE_VALDEVEZ.packId)
            }
            ArcosDeValdevezMap(
                cameraNode = cameraNode,
                overlayNodes = dynamicNodes,
                biomeFolderOverride = arcosFolder.takeIf { it.exists() },
                modifier = Modifier.fillMaxSize()
            )
        } else {
            val floorNode = CubeNode(
                engine = engine,
                size = Position(68f, 0.2f, 68f),
                center = Position(0f, -0.1f, 0f),
                materialInstance = materialLoader.createColorInstance(baseColor)
            )
            Scene(
                modifier = Modifier.fillMaxSize(),
                engine = engine,
                cameraNode = cameraNode,
                childNodes = listOf(floorNode) + dynamicNodes
            )
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp)
                .align(Alignment.TopCenter),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Card(
                colors = CardDefaults.cardColors(containerColor = Color(0xAA000000)),
                shape = RoundedCornerShape(12.dp)
            ) {
                Column(modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)) {
                    Text(
                        text = "Sibling: \${state.activeCharacter.name}",
                        color = Color.White,
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp
                    )
                    Text(
                        text = "Biome: \${state.currentBiome.displayName}",
                        color = Color(0xFF81D4FA),
                        fontSize = 12.sp
                    )
                    Text(
                        text = "Toy Parts: \${state.collectiblesScore} | Masks: \${state.imaginationMasksFound}",
                        color = Color(0xFFFFD54F),
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 12.sp
                    )
                    if (state.shadesVisionActive) {
                        Text(
                            text = "COOL SHADES ACTIVE",
                            color = Color(0xFFFF4081),
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 11.sp
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.weight(1f))

            Button(
                onClick = { gameEngine.nextBiome() },
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xCC333333))
            ) {
                Text("Next Biome", fontSize = 12.sp)
            }

            Spacer(modifier = Modifier.width(8.dp))

            Button(
                onClick = { gameEngine.toggleAutoJumpAssist() },
                colors = ButtonDefaults.buttonColors(
                    containerColor = if (state.assistAutoJump) Color(0xCC2E7D32) else Color(0xCC555555)
                )
            ) {
                Text(if (state.assistAutoJump) "Assist: ON" else "Assist: OFF", fontSize = 12.sp)
            }
        }

        TouchControls(
            activeCharacter = state.activeCharacter,
            isGrounded = state.isGrounded,
            shadesActive = state.shadesVisionActive,
            isCrawling = state.isCrawling,
            onMove = { x, z -> gameEngine.setInputVector(x, z) },
            onJump = { gameEngine.triggerJump() },
            onSpecial = { gameEngine.triggerSpecialAbility() },
            onSwap = { gameEngine.swapCharacter() },
            onCrawl = { gameEngine.toggleCrawl() },
            modifier = Modifier.fillMaxSize()
        )
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/santiagomara/game/MainActivity.kt',
    language: 'kotlin',
    content: `package com.santiagomara.game

import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.ui.Modifier
import com.santiagomara.game.audio.SoundEffectPlayer
import com.santiagomara.game.audio.StemAudioController

class MainActivity : ComponentActivity() {

    private lateinit var sfxPlayer: SoundEffectPlayer
    private lateinit var stemAudio: StemAudioController
    private lateinit var gameEngine: GameEngine

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        makeFullscreenImmersive()

        sfxPlayer = SoundEffectPlayer.createFromPackOrAssets(this)
        stemAudio = StemAudioController(this).apply { startBiomeStems() }
        gameEngine = GameEngine(sfxPlayer = sfxPlayer, stemAudio = stemAudio)

        setContent {
            MaterialTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    GameScreen(gameEngine = gameEngine)
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        makeFullscreenImmersive()
        stemAudio.resume()
        gameEngine.startLoop()
    }

    override fun onPause() {
        super.onPause()
        stemAudio.pause()
        gameEngine.stopLoop()
    }

    override fun onDestroy() {
        super.onDestroy()
        gameEngine.stopLoop()
        sfxPlayer.release()
        stemAudio.release()
    }

    private fun makeFullscreenImmersive() {
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false)
            window.insetsController?.let { controller ->
                controller.hide(WindowInsets.Type.statusBars() or WindowInsets.Type.navigationBars())
                controller.systemBarsBehavior =
                    WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            }
        } else {
            @Suppress("DEPRECATION")
            window.decorView.systemUiVisibility = (
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    or View.SYSTEM_UI_FLAG_FULLSCREEN
                )
        }
    }
}
`,
  },
  {
    path: 'tools/osm/fetch_arcos_osm.py',
    language: 'python',
    content: `import urllib.request
import json

OVERPASS_URL = "https://overpass-api.de/api/interpreter"

# Bounding Box: Arcos de Valdevez central historic perimeter + Rio Vez
# Format: (south, west, north, east)
BBOX = "41.8415,-8.4265,41.8520,-8.4110"

OVERPASS_QUERY = f"""
[out:json][timeout:60];
(
  way["building"]({BBOX});
  relation["building"]({BBOX});
  way["highway"]({BBOX});
  way["waterway"]({BBOX});
  way["natural"="water"]({BBOX});
);
out body;
>;
out skel qt;
"""


def fetch_osm_data():
    req = urllib.request.Request(
        OVERPASS_URL,
        data=OVERPASS_QUERY.encode("utf-8"),
        headers={"User-Agent": "SantiagoMaraGameEngine/1.1"},
    )
    with urllib.request.urlopen(req) as response:
        payload = response.read().decode("utf-8")
        data = json.loads(payload)
        with open("arcos_de_valdevez.json", "w", encoding="utf-8") as out_file:
            json.dump(data, out_file, indent=2)
    print("Saved arcos_de_valdevez.json successfully.")


if __name__ == "__main__":
    fetch_osm_data()
`,
  },
  {
    path: 'tools/osm/build_arcos_blender.py',
    language: 'python',
    content: `import bpy
import json
import math


def setup_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def create_mat(name, rgba, roughness=0.8):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def build_arcos():
    setup_scene()

    mat_whitewash = create_mat("MinhoWhiteWash", (0.92, 0.91, 0.88, 1.0), 0.7)
    mat_stone = create_mat("CobblestoneGrey", (0.35, 0.35, 0.38, 1.0), 0.9)
    mat_water = create_mat("RioVezBlue", (0.12, 0.38, 0.52, 1.0), 0.1)
    mat_terrain = create_mat("MinhoGrassGreen", (0.28, 0.45, 0.22, 1.0), 0.8)

    with open("arcos_de_valdevez.json", "r", encoding="utf-8") as f:
        osm_data = json.load(f)

    nodes = {
        n["id"]: (n["lat"], n["lon"])
        for n in osm_data.get("elements", [])
        if n["type"] == "node"
    }

    ref_lat, ref_lon = 41.8465, -8.4190
    lat_scale = 111139.0
    lon_scale = 111139.0 * math.cos(math.radians(ref_lat))

    def project(lat, lon):
        x = (lon - ref_lon) * lon_scale
        y = (lat - ref_lat) * lat_scale
        return (x, y, 0.0)

    bpy.ops.mesh.primitive_plane_add(size=2000, location=(0, 0, -0.05))
    ground = bpy.context.active_object
    ground.name = "Terrain_Base"
    ground.data.materials.append(mat_terrain)

    for elem in osm_data.get("elements", []):
        if elem.get("type") != "way":
            continue

        tags = elem.get("tags", {})
        way_nodes = [nodes[nid] for nid in elem.get("nodes", []) if nid in nodes]
        if len(way_nodes) < 2:
            continue

        if "building" in tags:
            pts = [project(lat, lon) for lat, lon in way_nodes]
            mesh = bpy.data.meshes.new("BuildingMesh")
            obj = bpy.data.objects.new("Building", mesh)
            bpy.context.collection.objects.link(obj)
            verts = [(p[0], p[1], 0.0) for p in pts]
            faces = [list(range(len(verts)))]
            mesh.from_pydata(verts, [], faces)
            mesh.update()
            obj.data.materials.append(mat_whitewash)
            mod = obj.modifiers.new(name="Extrude", type="SOLIDIFY")
            mod.thickness = 7.5
            mod.offset = 1.0

        elif "highway" in tags:
            curve_data = bpy.data.curves.new("RoadCurve", type="CURVE")
            curve_data.dimensions = "3D"
            spline = curve_data.splines.new("POLY")
            spline.points.add(len(way_nodes) - 1)
            for idx, (lat, lon) in enumerate(way_nodes):
                x, y, _ = project(lat, lon)
                spline.points[idx].co = (x, y, 0.02, 1.0)
            curve_obj = bpy.data.objects.new("Road", curve_data)
            bpy.context.collection.objects.link(curve_obj)
            curve_data.bevel_depth = 1.8
            curve_obj.data.materials.append(mat_stone)

        elif "waterway" in tags or tags.get("natural") == "water":
            curve_data = bpy.data.curves.new("RiverCurve", type="CURVE")
            curve_data.dimensions = "3D"
            spline = curve_data.splines.new("POLY")
            spline.points.add(len(way_nodes) - 1)
            for idx, (lat, lon) in enumerate(way_nodes):
                x, y, _ = project(lat, lon)
                spline.points[idx].co = (x, y, 0.01, 1.0)
            river_obj = bpy.data.objects.new("River", curve_data)
            bpy.context.collection.objects.link(river_obj)
            curve_data.bevel_depth = 6.0
            river_obj.data.materials.append(mat_water)

    bpy.ops.export_scene.gltf(
        filepath="arcos_de_valdevez.glb",
        export_format="GLB",
        use_selection=False,
        export_apply=True,
    )


if __name__ == "__main__":
    build_arcos()
`,
  },
  {
    path: '.gitignore',
    language: 'text',
    content: `*.iml
.gradle
/local.properties
/.idea
.DS_Store
/build
/app/build
/captures
.externalNativeBuild
.cxx
app/release.keystore
arcos_de_valdevez.json
`,
  },
  {
    path: 'LICENSE',
    language: 'text',
    content: `MIT License

Copyright (c) 2026 As Aventuras de Santiago e Mara Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
`,
  },
];
