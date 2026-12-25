package fr.cbrunel.mediadroid

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder

class MediaFilesTest {
    @get:Rule
    val temp = TemporaryFolder()

    @Test
    fun `recognises photos and videos whatever the case of the extension`() {
        assertEquals(Kind.PHOTO, MediaFiles.kindOf("IMG_1.JPG"))
        assertEquals(Kind.PHOTO, MediaFiles.kindOf("a.b.heic"))
        assertEquals(Kind.VIDEO, MediaFiles.kindOf("film.Mp4"))
        assertNull(MediaFiles.kindOf("notes.txt"))
        assertNull(MediaFiles.kindOf("jpg"))
    }

    @Test
    fun `sorts numbers by value`() {
        val names = listOf("IMG 10.jpg", "img 2.jpg", "IMG 1.jpg", "IMG 002b.jpg")
        assertEquals(
            listOf("IMG 1.jpg", "img 2.jpg", "IMG 002b.jpg", "IMG 10.jpg"),
            names.sortedWith(MediaFiles::compareNatural),
        )
    }

    @Test
    fun `handles digit runs longer than any number type`() {
        assertTrue(MediaFiles.compareNatural("20261225103000123456789012", "20261225103000123456789013") < 0)
    }

    @Test
    fun `lists folders first and leaves out what is not media`() {
        for (name in listOf("b.jpg", "a.mp4", "notes.txt", ".hidden.jpg")) temp.newFile(name)
        for (name in listOf("Vacances", "Android", ".Trashes")) temp.newFolder(name)
        assertEquals(
            listOf("Vacances", "a.mp4", "b.jpg"),
            MediaFiles.list(temp.root, isDriveRoot = true).map { it.file.name },
        )
        assertEquals(
            listOf("Android", "Vacances", "a.mp4", "b.jpg"),
            MediaFiles.list(temp.root, isDriveRoot = false).map { it.file.name },
        )
    }

    @Test
    fun `hides the empty folders that Android adds to a drive`() {
        temp.newFolder("Music")
        temp.newFolder("DCIM", ".thumbnails")
        temp.newFolder("Pictures").resolve("a.jpg").createNewFile()
        temp.newFolder("Vide")
        assertEquals(
            listOf("Pictures", "Vide"),
            MediaFiles.list(temp.root, isDriveRoot = true).map { it.file.name },
        )
    }

    @Test
    fun `returns nothing for an unplugged drive`() {
        assertEquals(emptyList<Entry>(), MediaFiles.list(temp.root.resolve("gone"), isDriveRoot = true))
    }

    @Test
    fun `decodes photos no smaller than shown`() {
        assertEquals(2, sampleSize(4000, 3000, 1920, 1080))
        assertEquals(8, sampleSize(16000, 4000, 1920, 1080))
        assertEquals(1, sampleSize(800, 600, 1920, 1080))
    }
}
