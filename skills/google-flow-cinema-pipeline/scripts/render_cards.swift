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
    let out: String
    let text_cn: String
    let text_en: String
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

func drawCentered(_ text: String, y: CGFloat, width: CGFloat, font: NSFont, fg: NSColor, tracking: CGFloat = 0, shadow: Bool = false) {
    if text.isEmpty { return }
    let style = NSMutableParagraphStyle()
    style.alignment = .center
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
    ns.draw(in: NSRect(x: 90, y: y, width: width - 180, height: 150))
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
    let fEn  = NSFont(name: "Georgia", size: 86) ?? NSFont.systemFont(ofSize: 86, weight: .light)
    let fCn  = NSFont(name: "Songti SC Bold", size: 46) ?? NSFont(name: "PingFangSC-Medium", size: 46) ?? NSFont.systemFont(ofSize: 46)
    let fSub = NSFont(name: "Georgia-Italic", size: 26) ?? NSFont.systemFont(ofSize: 26)

    drawCentered(spec.eyebrow.uppercased(), y: 710, width: W, font: fEye, fg: accent, tracking: 5.0)
    drawCentered(spec.title_en, y: 565, width: W, font: fEn, fg: color(246,242,232), tracking: 2.5, shadow: true)
    drawCentered(spec.title_cn, y: 445, width: W, font: fCn, fg: color(242,232,212), tracking: 9.0, shadow: true)
    drawCentered(spec.subtitle, y: 260, width: W, font: fSub, fg: color(220,212,202,0.88), tracking: 0.8)

    NSGraphicsContext.restoreGraphicsState()
    try savePNG(rep, to: spec.out)
}

func makeFittedAttributed(_ text: String, fontName: String, fallbackName: String, baseSize: CGFloat, minSize: CGFloat, fg: NSColor, kern: CGFloat, shadow: NSShadow, maxWidth: CGFloat) -> (NSAttributedString, CGSize) {
    let style = NSMutableParagraphStyle()
    style.alignment = .center
    style.lineBreakMode = .byWordWrapping
    style.lineSpacing = 3

    var size = baseSize
    while size >= minSize {
        let f = NSFont(name: fontName, size: size) ?? NSFont(name: fallbackName, size: size) ?? NSFont.systemFont(ofSize: size, weight: .medium)
        let a = NSAttributedString(string: text, attributes: [
            .font: f,
            .foregroundColor: fg,
            .kern: kern,
            .shadow: shadow,
            .paragraphStyle: style
        ])
        let sz = a.size()
        if sz.width <= maxWidth {
            return (a, sz)
        }
        size -= 2.0
    }
    let f = NSFont(name: fontName, size: minSize) ?? NSFont(name: fallbackName, size: minSize) ?? NSFont.systemFont(ofSize: minSize, weight: .medium)
    let a = NSAttributedString(string: text, attributes: [
        .font: f,
        .foregroundColor: fg,
        .kern: kern * 0.6,
        .shadow: shadow,
        .paragraphStyle: style
    ])
    let rect = a.boundingRect(with: NSSize(width: maxWidth, height: 200), options: [.usesLineFragmentOrigin, .usesFontLeading])
    return (a, NSSize(width: ceil(rect.width), height: ceil(rect.height)))
}

func renderBilingualSub(_ spec: SubSpec) throws {
    let W: CGFloat = 1920, H: CGFloat = 1080
    let rep = makeBitmap(w: 1920, h: 1080)
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    let ctx = NSGraphicsContext.current!.cgContext
    ctx.clear(CGRect(x: 0, y: 0, width: W, height: H))

    let sh = NSShadow()
    sh.shadowColor = NSColor(white: 0, alpha: 0.94)
    sh.shadowOffset = NSSize(width: 0, height: -1.5)
    sh.shadowBlurRadius = 8

    let maxTextW: CGFloat = 1660
    let (aCn, szCn) = makeFittedAttributed(spec.text_cn, fontName: "PingFangSC-Medium", fallbackName: "STHeitiSC-Medium", baseSize: 35, minSize: 27, fg: color(248, 244, 236, 0.98), kern: 1.3, shadow: sh, maxWidth: maxTextW)
    let (aEn, szEn) = makeFittedAttributed(spec.text_en, fontName: "Georgia", fallbackName: "Helvetica", baseSize: 24, minSize: 19, fg: color(226, 216, 200, 0.93), kern: 0.3, shadow: sh, maxWidth: maxTextW)

    let gap: CGFloat = 7
    let padX: CGFloat = 38, padY: CGFloat = 15
    let contentW = max(szCn.width, szEn.width)
    let contentH = szCn.height + gap + szEn.height
    let bw = min(W - 100, contentW + padX * 2)
    let bh = contentH + padY * 2
    let bx = (W - bw) / 2.0
    let by: CGFloat = 42

    ctx.setFillColor(color(8, 8, 14, 0.68).cgColor)
    ctx.fill(CGRect(x: bx, y: by, width: bw, height: bh))
    ctx.setFillColor(color(215, 168, 99, 0.78).cgColor)
    ctx.fill(CGRect(x: bx, y: by, width: bw, height: 2.5))

    let drawW = min(maxTextW, bw - padX * 2) + 8
    let drawX = (W - drawW) / 2.0
    aEn.draw(with: NSRect(x: drawX, y: by + padY, width: drawW, height: szEn.height + 6), options: [.usesLineFragmentOrigin, .usesFontLeading])
    aCn.draw(with: NSRect(x: drawX, y: by + padY + szEn.height + gap, width: drawW, height: szCn.height + 6), options: [.usesLineFragmentOrigin, .usesFontLeading])

    NSGraphicsContext.restoreGraphicsState()
    try savePNG(rep, to: spec.out)
}

let jobPath = CommandLine.arguments[1]
let data = try Data(contentsOf: URL(fileURLWithPath: jobPath))
let job = try JSONDecoder().decode(RenderJob.self, from: data)
for c in job.cards { try renderCard(c) }
for s in job.subs  { try renderBilingualSub(s) }
print("SWIFT_1080P_AUTOFIT_OK: \(job.cards.count) cards, \(job.subs.count) subs")
