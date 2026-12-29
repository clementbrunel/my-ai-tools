package fr.cbrunel.mediadroid

import android.media.ExifInterface
import org.junit.Assert.assertEquals
import org.junit.Test

class ViewerTest {
    @Test
    fun `writes the hours of long videos only`() {
        assertEquals("0:00", formatTime(-1))
        assertEquals("4:05", formatTime(245_900))
        assertEquals("59:59", formatTime(3_599_000))
        assertEquals("1:04:05", formatTime(3_845_000))
    }

    @Test
    fun `turns photos upright, mirrored ones included`() {
        assertEquals(Orientation(0), orientationOf(ExifInterface.ORIENTATION_NORMAL))
        assertEquals(Orientation(0), orientationOf(ExifInterface.ORIENTATION_UNDEFINED))
        assertEquals(Orientation(90), orientationOf(ExifInterface.ORIENTATION_ROTATE_90))
        assertEquals(Orientation(90, isMirrored = true), orientationOf(ExifInterface.ORIENTATION_TRANSPOSE))
        assertEquals(Orientation(270, isMirrored = true), orientationOf(ExifInterface.ORIENTATION_TRANSVERSE))
    }
}
