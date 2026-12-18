package dev.taskdesk.mobile

import java.nio.ByteBuffer
import java.nio.charset.CharacterCodingException
import java.nio.charset.CodingErrorAction

/**
 * The text of a CSV file picked for the to-do import (ui/TodoSettings.kt), the rule of web/csvtext.ts with the cases of
 * web/csvtext.cases.json (CsvTextTest; the iPhone's CsvText.swift runs them too). A byte order mark decides first
 * (UTF-8, or UTF-16 as Excel's "Unicode Text" writes it). Without one, valid UTF-8 is UTF-8 and anything else is
 * Windows-1252: Excel on Windows saves "CSV (Comma delimited)" in the system's code page.
 */
object CsvText {
    fun decode(b: ByteArray): String {
        val u = { i: Int -> b[i].toInt() and 0xFF }
        if (b.size >= 2 && u(0) == 0xFF && u(1) == 0xFE) return String(b, 2, b.size - 2, Charsets.UTF_16LE)
        if (b.size >= 2 && u(0) == 0xFE && u(1) == 0xFF) return String(b, 2, b.size - 2, Charsets.UTF_16BE)
        val skip = if (b.size >= 3 && u(0) == 0xEF && u(1) == 0xBB && u(2) == 0xBF) 3 else 0
        try {
            return Charsets.UTF_8.newDecoder()
                .onMalformedInput(CodingErrorAction.REPORT)
                .onUnmappableCharacter(CodingErrorAction.REPORT)
                .decode(ByteBuffer.wrap(b, skip, b.size - skip))
                .toString()
        } catch (_: CharacterCodingException) {
        }
        val out = StringBuilder(b.size)
        for (i in b.indices) {
            val x = u(i)
            out.append((if (x in 0x80..0x9F) CP1252[x - 0x80] else x).toChar())
        }
        return out.toString()
    }

    /** Windows-1252's 0x80–0x9F, where it differs from Latin-1; its five unused bytes stay as they are. */
    val CP1252 = intArrayOf(
        0x20AC, 0x81, 0x201A, 0x192, 0x201E, 0x2026, 0x2020, 0x2021, 0x2C6, 0x2030, 0x160, 0x2039, 0x152, 0x8D, 0x17D, 0x8F,
        0x90, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2013, 0x2014, 0x2DC, 0x2122, 0x161, 0x203A, 0x153, 0x9D, 0x17E, 0x178,
    )
}
