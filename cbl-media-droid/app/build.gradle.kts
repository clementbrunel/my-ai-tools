plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "fr.cbrunel.mediadroid"
    compileSdk = 35

    defaultConfig {
        applicationId = "fr.cbrunel.mediadroid"
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "0.1.0"
    }

    // The same app, twice: Android only lets it read USB drives its own way on each side of targetSdk 30.
    flavorDimensions += "android"
    productFlavors {
        create("universal") {
            dimension = "android"
            minSdk = 21
            // Deliberately 29: with requestLegacyExternalStorage, it is what lets the app read a USB drive
            // through plain file paths on every Android version. Android TV 11 and 12 have no "all files
            // access" screen, which targetSdk 30+ would require. The app is not meant for the Play Store.
            targetSdk = 29
        }
        // For recent devices, where targetSdk 29 triggers a security warning at installation.
        // Reads the drives through the "all files access" setting.
        create("recent") {
            dimension = "android"
            minSdk = 33
            targetSdk = 35
        }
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
