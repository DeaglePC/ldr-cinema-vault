import AppKit
import Foundation

struct CardSpec: Codable {
    let out: String
    let eyebrow: String
    let title_en: String
    let title_cn: String
    let subtitle: String
    let palette: String
}

struct SubSpec: Codable {
    let id: String?
    let out: String
    let text_cn: String
    let text_en: String
    let style: String? // "clean" (default cinema stroke+shadow) or "boxed" (accessibility ribbon)
}

struct RenderJob: Codable {
    let cards: [CardSpec]
    let subs: [SubSpec]
}

func color(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat, _ a: CGFloat = 1.0) -> NSColor {
    NSColor(srgbRed: r/255.0, green: g/255.0, blue: b/255.0, alpha: a)
}

func savePNG(_ rep: NSBitmapImageRep, to path: String) throws {
    guard let data = rep.representation(using: .png, properties: [:]) else {
        throw NSError(domain: "png", code: 1)
    }
    try data.write(to: URL(fileURLWithPath: path))
}

func makeBitmap(w: Int, h: Int) -> NSBitmapImageRep {
    NSBitmapImageRep(
        bitmapDataPlanes: nil,
        pixelsWide: w,
        pixelsHigh: h,
        bitsPerSample: 8,
        samplesPerPixel: 4,
        hasAlpha: true,
        isPlanar: false,
        colorSpaceName: .calibratedRGB,
        bytesPerRow: 0,
        bitsPerPixel: 0
    )!
}

func measureLines(_ attr: NSAttributedString, maxWidth: CGFloat) -> (CGSize, Int) {
    let storage = NSTextStorage(attributedString: attr)
    let container = NSTextContainer(size: NSSize(width: maxWidth, height: 1000))
    container.lineFragmentPadding = 0
    let layout = NSLayoutManager()
    layout.addTextContainer(container)
    storage.addLayoutManager(layout)
    layout.ensureLayout(for: container)
    let used = layout.usedRect(for: container)
    var lines = 0
    var idx = 0
    let glyphCount = layout.numberOfGlyphs
    while idx < glyphCount {
        var r = NSRange(location: 0, length: 0)
        layout.lineFragmentRect(forGlyphAt: idx, effectiveRange: &r)
        lines += 1
        idx = NSMaxRange(r)
    }
    return (NSSize(width: ceil(used.width), height: ceil(used.height)), max(1, lines))
}

func drawCenteredMeasured(_ text: String, y: CGFloat, width: CGFloat, maxHeight: CGFloat, font: NSFont, fg: NSColor, tracking: CGFloat = 0, shadow: Bool = false) throws {
    if text.isEmpty { return }
    let style = NSMutableParagraphStyle()
    style.alignment = .center
    style.lineBreakMode = .byWordWrapping
    var attrs: [NSAttributedString.Key: Any] = [
        .font: font,
        .foregroundColor: fg,
        .paragraphStyle: style,
        .kern: tracking
    ]
    if shadow {
        let sh = NSShadow()
        sh.shadowColor = NSColor(white: 0, alpha: 0.80)
        sh.shadowOffset = NSSize(width: 0, height: -2)
        sh.shadowBlurRadius = 8
        attrs[.shadow] = sh
    }
    let ns = NSAttributedString(string: text, attributes: attrs)
    let (sz, _) = measureLines(ns, maxWidth: width - 180)
    if sz.height > maxHeight {
        throw NSError(domain: "card_overflow", code: 2, userInfo: [NSLocalizedDescriptionKey: "Card text exceeds box height (\(sz.height) > \(maxHeight)): \(text)"])
    }
    ns.draw(with: NSRect(x: 90, y: y, width: width - 180, height: sz.height + 12), options: [.usesLineFragmentOrigin, .usesFontLeading])
}

func renderCard(_ spec: CardSpec) throws {
    let W: CGFloat = 1920, H: CGFloat = 1080
    let rep = makeBitmap(w: 1920, h: 1080)
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    let ctx = NSGraphicsContext.current!.cgContext

    let pals: [String: (NSColor, NSColor, NSColor, NSColor)] = [
        "indigo": (color(12,13,28), color(42,33,66), color(114,72,96), color(228,182,114)),
        "ochre":  (color(24,20,22), color(68,52,44), color(146,104,76), color(236,198,128)),
        "lav":    (color(22,20,40), color(74,58,104), color(168,116,136), color(242,212,148)),
        "rust":   (color(26,15,20), color(86,38,42), color(172,88,68), color(242,196,124)),
        "mars":   (color(20,14,34), color(92,50,76), color(194,102,84), color(246,216,144))
    ]
    let (c0, c1, c2, accent) = pals[spec.palette] ?? pals["indigo"]!
    let grad = NSGradient(colorsAndLocations: (c2, 0.0), (c1, 0.42), (c0, 1.0))!
    grad.draw(in: NSRect(x: 0, y: 0, width: W, height: H), angle: 90)

    ctx.setStrokeColor(color(242,236,222,0.44).cgColor)
    ctx.setLineWidth(1.5)
    ctx.stroke(CGRect(x: 56, y: 56, width: W - 112, height: H - 112))
    ctx.setStrokeColor(accent.withAlphaComponent(0.68).cgColor)
    ctx.stroke(CGRect(x: 68, y: 68, width: W - 136, height: H - 136))

    let cx = W / 2.0, cy = H * 0.52
    ctx.setStrokeColor(color(242,236,222,0.16).cgColor)
    ctx.strokeEllipse(in: CGRect(x: cx - 330, y: cy - 330, width: 660, height: 660))
    ctx.setStrokeColor(accent.withAlphaComponent(0.28).cgColor)
    ctx.strokeEllipse(in: CGRect(x: cx - 480, y: cy - 102, width: 960, height: 204))

    ctx.setFillColor(color(224,76,64,0.95).cgColor)
    ctx.fillEllipse(in: CGRect(x: cx - 7, y: H - 165, width: 14, height: 14))

    ctx.setStrokeColor(accent.withAlphaComponent(0.78).cgColor)
    ctx.move(to: CGPoint(x: cx - 155, y: 446))
    ctx.addLine(to: CGPoint(x: cx + 155, y: 446))
    ctx.strokePath()

    let fEye = NSFont(name: "Menlo", size: 19) ?? NSFont.monospacedSystemFont(ofSize: 19, weight: .regular)
    let fEn  = NSFont(name: "Georgia", size: 84) ?? NSFont.systemFont(ofSize: 84, weight: .light)
    let fCn  = NSFont(name: "Songti SC Bold", size: 46) ?? NSFont(name: "PingFangSC-Medium", size: 46) ?? NSFont.systemFont(ofSize: 46)
    let fSub = NSFont(name: "Georgia-Italic", size: 26) ?? NSFont.systemFont(ofSize: 26)

    try drawCenteredMeasured(spec.eyebrow.uppercased(), y: 710, width: W, maxHeight: 70, font: fEye, fg: accent, tracking: 5.0)
    try drawCenteredMeasured(spec.title_en, y: 565, width: W, maxHeight: 130, font: fEn, fg: color(246,242,232), tracking: 2.5, shadow: true)
    try drawCenteredMeasured(spec.title_cn, y: 460, width: W, maxHeight: 90, font: fCn, fg: color(242,232,212), tracking: 9.0, shadow: true)
    try drawCenteredMeasured(spec.subtitle, y: 270, width: W, maxHeight: 110, font: fSub, fg: color(220,212,202,0.88), tracking: 0.8)

    NSGraphicsContext.restoreGraphicsState()
    try savePNG(rep, to: spec.out)
}

func makeFittedAttributed(
    _ text: String,
    fontName: String,
    fallbackName: String,
    baseSize: CGFloat,
    minSize: CGFloat,
    fg: NSColor,
    kern: CGFloat,
    shadow: NSShadow,
    maxWidth: CGFloat,
    stroke: Bool,
    maxLines: Int
) -> (NSAttributedString, CGSize, Bool) {
    let style = NSMutableParagraphStyle()
    style.alignment = .center
    style.lineBreakMode = .byWordWrapping
    style.lineSpacing = 3

    func build(_ sz: CGFloat, _ k: CGFloat) -> NSAttributedString {
        let f = NSFont(name: fontName, size: sz) ?? NSFont(name: fallbackName, size: sz) ?? NSFont.systemFont(ofSize: sz, weight: .medium)
        var attrs: [NSAttributedString.Key: Any] = [
            .font: f,
            .foregroundColor: fg,
            .kern: k,
            .shadow: shadow,
            .paragraphStyle: style
        ]
        if stroke {
            attrs[.strokeColor] = NSColor(white: 0.0, alpha: 0.90)
            attrs[.strokeWidth] = -3.4
        }
        return NSAttributedString(string: text, attributes: attrs)
    }

    // Prefer 1 line down to minSize
    var s = baseSize
    while s >= minSize {
        let a = build(s, kern)
        let (sz, lines) = measureLines(a, maxWidth: maxWidth)
        if lines == 1 && sz.width <= maxWidth {
            return (a, sz, true)
        }
        s -= 2.0
    }
    // Wrap at minSize up to maxLines
    let a = build(minSize, kern * 0.6)
    let (sz, lines) = measureLines(a, maxWidth: maxWidth)
    return (a, sz, lines <= maxLines)
}

func renderBilingualSub(_ spec: SubSpec) throws -> String? {
    let W: CGFloat = 1920, H: CGFloat = 1080
    let rep = makeBitmap(w: 1920, h: 1080)
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    let ctx = NSGraphicsContext.current!.cgContext
    ctx.clear(CGRect(x: 0, y: 0, width: W, height: H))

    let mode = (spec.style ?? "clean").lowercased()
    let isBoxed = (mode == "boxed")

    let sh = NSShadow()
    sh.shadowColor = NSColor(white: 0, alpha: isBoxed ? 0.94 : 0.98)
    sh.shadowOffset = NSSize(width: 0, height: -2.0)
    sh.shadowBlurRadius = isBoxed ? 8 : 11

    let maxTextW: CGFloat = 1600
    let (aCn, szCn, okCn) = spec.text_cn.isEmpty
        ? (NSAttributedString(), CGSize.zero, true)
        : makeFittedAttributed(spec.text_cn, fontName: "PingFangSC-Medium", fallbackName: "STHeitiSC-Medium", baseSize: 36, minSize: 27, fg: color(250, 248, 242, 0.99), kern: 1.1, shadow: sh, maxWidth: maxTextW, stroke: !isBoxed, maxLines: 2)
    let (aEn, szEn, okEn) = spec.text_en.isEmpty
        ? (NSAttributedString(), CGSize.zero, true)
        : makeFittedAttributed(spec.text_en, fontName: "Georgia", fallbackName: "Helvetica", baseSize: 25, minSize: 19, fg: color(236, 228, 212, 0.96), kern: 0.25, shadow: sh, maxWidth: maxTextW, stroke: !isBoxed, maxLines: 2)

    if !okCn || !okEn {
        NSGraphicsContext.restoreGraphicsState()
        return spec.id ?? spec.out
    }

    let gap: CGFloat = (szCn.height > 0 && szEn.height > 0) ? 7 : 0
    let padX: CGFloat = isBoxed ? 34 : 0
    let padY: CGFloat = isBoxed ? 14 : 0
    let contentW = max(szCn.width, szEn.width)
    let contentH = szCn.height + gap + szEn.height
    let bw = min(W - 120, contentW + padX * 2)
    let bh = contentH + padY * 2
    let bx = (W - bw) / 2.0
    let by: CGFloat = 52

    if isBoxed {
        ctx.setFillColor(color(8, 8, 14, 0.66).cgColor)
        ctx.fill(CGRect(x: bx, y: by, width: bw, height: bh))
    }

    let drawW = min(maxTextW, W - 160)
    let drawX = (W - drawW) / 2.0
    if szEn.height > 0 {
        aEn.draw(with: NSRect(x: drawX, y: by + padY, width: drawW, height: szEn.height + 6), options: [.usesLineFragmentOrigin, .usesFontLeading])
    }
    if szCn.height > 0 {
        aCn.draw(with: NSRect(x: drawX, y: by + padY + szEn.height + gap, width: drawW, height: szCn.height + 6), options: [.usesLineFragmentOrigin, .usesFontLeading])
    }

    NSGraphicsContext.restoreGraphicsState()
    try savePNG(rep, to: spec.out)
    return nil
}

let jobPath = CommandLine.arguments[1]
let data = try Data(contentsOf: URL(fileURLWithPath: jobPath))
let job = try JSONDecoder().decode(RenderJob.self, from: data)
for c in job.cards { try renderCard(c) }
var overflowCues: [String] = []
for s in job.subs {
    if let bad = try renderBilingualSub(s) {
        overflowCues.append(bad)
    }
}
if !overflowCues.isEmpty {
    fputs("ERROR: Subtitle cues exceed safe 2-line box and must be split: \(overflowCues.joined(separator: ", "))\n", stderr)
    exit(2)
}
print("SWIFT_1080P_V3_OK: \(job.cards.count) cards, \(job.subs.count) subs")
