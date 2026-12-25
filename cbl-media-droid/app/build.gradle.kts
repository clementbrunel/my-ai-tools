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
        targetSdk = 29
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "0.1.0"
    }

    signingConfigs {
        // Not a secret: a fixed key committed on purpose, so that each build installs over the previous one.
        create("sideload") {
            storeFile = file("../sideload.keystore")
            storePassword = "android"
            keyAlias = "sideload"
            keyPassword = "android"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.getByName("sideload")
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
