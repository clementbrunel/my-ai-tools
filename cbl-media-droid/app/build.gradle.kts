plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "fr.cbrunel.mediadroid"
    compileSdk = 35

    defaultConfig {
        applicationId = "fr.cbrunel.mediadroid"
        minSdk = 21
        // Deliberately 29: with requestLegacyExternalStorage, it is what lets the app read a USB drive
        // through plain file paths on every Android version. Android TV 11 and 12 have no "all files
        // access" screen, which targetSdk 30+ would require. The app is not meant for the Play Store.
        targetSdk = 35
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "0.1.0"
    }

    // Set by CI from a repository secret. Without it, the debug key is used: good for tests, never published.
    val signingKeystore = System.getenv("SIGNING_KEYSTORE")
    if (signingKeystore != null) {
        signingConfigs {
            create("release") {
                storeFile = file(signingKeystore)
                storeType = "PKCS12"
                storePassword = System.getenv("SIGNING_PASSWORD")
                keyAlias = "cbl-media-droid"
                keyPassword = System.getenv("SIGNING_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.getByName(if (signingKeystore != null) "release" else "debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }

    lint {
        // Play Store rule, see targetSdk above.
        disable += "ExpiredTargetSdkVersion"
        // Show the findings in the CI log.
        textReport = true
        textOutput = file("stdout")
    }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
}
