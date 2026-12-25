package fr.cbrunel.mediadroid

import java.io.File

enum class Kind { FOLDER, PHOTO, VIDEO }

data class Entry(val file: File, val kind: Kind)

/** What the app shows of a folder: sub-folders first, then photos and videos together, in natural name order. */
object MediaFiles {
    private val photos = setOf("jpg", "jpeg", "png", "webp", "gif", "bmp", "heic", "heif")
    private val videos = setOf(
        "mp4", "m4v", "mov", "3gp", "mkv", "webm", "avi", "mpg", "mpeg", "ts", "mts", "m2ts", "wmv",
    )

    /** Folders that systems create by themselves at the root of a drive. */
    private val systemFolders = setOf(
        "android", "lost.dir", "lost+found", "system volume information", "\$recycle.bin",
    )

    /** Folders that Android 11 and later create, empty, on every drive that is plugged in. */
    private val standardFolders = setOf(
        "alarms", "audiobooks", "dcim", "documents", "download", "movies", "music", "notifications", "pictures",
        "podcasts", "recordings", "ringtones",
    )

    fun kindOf(name: String): Kind? = when (name.substringAfterLast('.', "").lowercase()) {
        in photos -> Kind.PHOTO
        in videos -> Kind.VIDEO
        else -> null
    }

    fun list(folder: File, isDriveRoot: Boolean): List<Entry> =
        folder.listFiles().orEmpty()
            .filterNot { it.name.startsWith(".") }
            .filterNot { isDriveRoot && isClutter(it) }
            .mapNotNull { file ->
                val kind = if (file.isDirectory) Kind.FOLDER else kindOf(file.name)
                kind?.let { Entry(file, it) }
            }
            .sortedWith { a, b ->
                val foldersFirst = (a.kind != Kind.FOLDER).compareTo(b.kind != Kind.FOLDER)
                if (foldersFirst != 0) foldersFirst else compareNatural(a.file.name, b.file.name)
            }

    private fun isClutter(file: File): Boolean = when (file.name.lowercase()) {
        in systemFolders -> true
        in standardFolders -> file.list()?.all { it.startsWith(".") } ?: false
        else -> false
    }

    /** Compares runs of digits as numbers, so that "IMG 2" comes before "IMG 10". */
    fun compareNatural(a: String, b: String): Int {
        var i = 0
        var j = 0
        while (i < a.length && j < b.length) {
            if (isDigit(a[i]) && isDigit(b[j])) {
                val runA = digitsFrom(a, i)
                val runB = digitsFrom(b, j)
                val x = runA.trimStart('0')
                val y = runB.trimStart('0')
                val order = if (x.length != y.length) x.length.compareTo(y.length) else x.compareTo(y)
                if (order != 0) return order
                i += runA.length
                j += runB.length
            } else {
                val order = a[i].lowercaseChar().compareTo(b[j].lowercaseChar())
                if (order != 0) return order
                i++
                j++
            }
        }
        val order = (a.length - i).compareTo(b.length - j)
        return if (order != 0) order else a.compareTo(b)
    }

    private fun isDigit(c: Char) = c in '0'..'9'

    private fun digitsFrom(s: String, start: Int): String {
        var end = start
        while (end < s.length && isDigit(s[end])) end++
        return s.substring(start, end)
    }
}
