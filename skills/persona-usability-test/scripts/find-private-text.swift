// OCR every screenshot with Apple Vision and print the ones that still show private text.
// usage: swift find-private-text.swift "email@x.com,Full Name,handle" shots/*.png
import Foundation
import Vision
import AppKit

let args = Array(CommandLine.arguments.dropFirst())
guard args.count >= 2 else {
    print("usage: swift find-private-text.swift \"needle1,needle2\" image.png ...")
    exit(2)
}
let needles = args[0].lowercased().split(separator: ",").map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
for path in args.dropFirst() {
    guard let img = NSImage(contentsOfFile: path),
          let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { continue }
    let req = VNRecognizeTextRequest()
    req.recognitionLevel = .fast
    try? VNImageRequestHandler(cgImage: cg).perform([req])
    let text = (req.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: " ").lowercased()
    let hits = needles.filter { text.contains($0) }
    if !hits.isEmpty { print(path, hits.joined(separator: ",")) }
}
