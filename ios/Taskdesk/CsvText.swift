import Foundation

/// The text of a CSV file picked for the to-do import (TodoSettings), the rule of web/csvtext.ts with the cases of
/// web/csvtext.cases.json (CsvTextTests; Android's CsvText.kt runs them too). A byte order mark decides first (UTF-8,
/// or UTF-16 as Excel's "Unicode Text" writes it). Without one, valid UTF-8 is UTF-8 and anything else is
/// Windows-1252: Excel on Windows saves "CSV (Comma delimited)" in the system's code page.
enum CsvText {
    static func decode(_ data: Data) -> String {
        let b = [UInt8](data)
        if b.count >= 2, b[0] == 0xFF, b[1] == 0xFE { return utf16(b.dropFirst(2), little: true) }
        if b.count >= 2, b[0] == 0xFE, b[1] == 0xFF { return utf16(b.dropFirst(2), little: false) }
        let body = b.starts(with: [0xEF, 0xBB, 0xBF]) ? Array(b.dropFirst(3)) : b
        if let s = String(data: Data(body), encoding: .utf8) { return s }
        var out = String.UnicodeScalarView()
        for x in b { out.append(Unicode.Scalar(x >= 0x80 && x <= 0x9F ? cp1252[Int(x) - 0x80] : UInt32(x))!) }
        return String(out)
    }

    /// Windows-1252's 0x80–0x9F, where it differs from Latin-1; its five unused bytes stay as they are.
    static let cp1252: [UInt32] = [
        0x20AC, 0x81, 0x201A, 0x192, 0x201E, 0x2026, 0x2020, 0x2021, 0x2C6, 0x2030, 0x160, 0x2039, 0x152, 0x8D, 0x17D, 0x8F,
        0x90, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2013, 0x2014, 0x2DC, 0x2122, 0x161, 0x203A, 0x153, 0x9D, 0x17E, 0x178,
    ]

    private static func utf16(_ bytes: ArraySlice<UInt8>, little: Bool) -> String {
        let a = Array(bytes)
        var units: [UInt16] = []
        var i = 0
        while i + 1 < a.count {
            let lo = UInt16(little ? a[i] : a[i + 1])
            let hi = UInt16(little ? a[i + 1] : a[i])
            units.append(hi << 8 | lo)
            i += 2
        }
        return String(decoding: units, as: UTF16.self)
    }
}
