package fr.cbrunel.mediadroid

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class VideoReportTest {
    @Test
    fun `names the usual formats`() {
        assertEquals("HEVC 10 bits, 3840 × 2160", describe("video/hevc", 2, 3840, 2160))
        assertEquals("HEVC 10 bits, 3840 × 2160", describe("video/hevc", 0x1000, 3840, 2160))
        assertEquals("HEVC, 1920 × 1080", describe("video/hevc", 1, 1920, 1080))
        assertEquals("H.264, 1920 × 1080", describe("video/avc", 8, 1920, 1080))
        assertEquals("AC-3", describe("audio/ac3", null, null, null))
    }

    @Test
    fun `falls back to the technical name`() {
        assertEquals("X-NEW", describe("video/x-new", null, null, null))
    }

    @Test
    fun `only blames the picture when no picture track can be decoded`() {
        val sound = Track("audio/mp4a-latm", "AAC", isSupported = true)
        val good = Track("video/avc", "H.264", isSupported = true)
        val bad = Track("video/hevc", "HEVC", isSupported = false)
        assertTrue(VideoReport("MP4", true, listOf(sound, bad)).hasOnlyUnsupportedPictures)
        assertFalse(VideoReport("MP4", true, listOf(sound, bad, good)).hasOnlyUnsupportedPictures)
        assertFalse(VideoReport("MP4", true, listOf(sound)).hasOnlyUnsupportedPictures)
        assertFalse(VideoReport("MP4", true, emptyList()).hasOnlyUnsupportedPictures)
    }
}
