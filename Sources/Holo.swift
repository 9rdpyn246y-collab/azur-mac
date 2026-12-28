// Holo — le mode Holo : la caméra en fond, le suivi des mains (Vision d'Apple) et les vidéos en direct.
// L'image de la caméra ne quitte jamais l'app et n'est jamais enregistrée : la page reçoit seulement la position des doigts.
import AVFoundation
import Cocoa
import Vision
import WebKit

/// Une vue que la souris traverse : les vidéos sont dessinées sous la page, qui garde la main.
final class VueMorte: NSView { override func hitTest(_ point: NSPoint) -> NSView? { nil }; override var isFlipped: Bool { true } }

final class Holo: NSObject, AVCaptureVideoDataOutputSampleBufferDelegate, WKNavigationDelegate, WKUIDelegate {
    var versPage: (([String: Any]) -> Void)?
    private(set) var actif = false
    private let fond = VueMorte()
    private let scene = VueMorte()
    private var videos: [String: WKWebView] = [:]
    private var session: AVCaptureSession?
    private var image: AVCaptureVideoPreviewLayer?
    private let file = DispatchQueue(label: "azur.camera")
    private let demande: VNDetectHumanHandPoseRequest = { let r = VNDetectHumanHandPoseRequest(); r.maximumHandCount = 2; return r }()
    private var vides = 0
    private static let doigts: [VNHumanHandPoseObservation.JointName] = [
        .wrist, .thumbCMC, .thumbMP, .thumbIP, .thumbTip, .indexMCP, .indexPIP, .indexDIP, .indexTip,
        .middleMCP, .middlePIP, .middleDIP, .middleTip, .ringMCP, .ringPIP, .ringDIP, .ringTip,
        .littleMCP, .littlePIP, .littleDIP, .littleTip]

    // MARK: - Entrer et sortir

    func entre(dans hote: NSView, sous web: NSView, camera: Bool) {
        guard !actif else { return }
        actif = true
        for v in [fond, scene] { v.frame = hote.bounds; v.autoresizingMask = [.width, .height]; v.wantsLayer = true }
        fond.layer?.backgroundColor = NSColor(srgbRed: 2 / 255, green: 12 / 255, blue: 26 / 255, alpha: 1).cgColor
        hote.addSubview(fond, positioned: .below, relativeTo: web)
        hote.addSubview(scene, positioned: .above, relativeTo: fond)
        guard camera else { versPage?(["t": "holo", "on": true, "camera": false]); return }
        AVCaptureDevice.requestAccess(for: .video) { ok in
            DispatchQueue.main.async {
                guard self.actif else { return }
                guard ok else {
                    self.versPage?(["t": "holo", "on": true, "camera": false, "erreur": "Autorise la caméra pour Azur Mac dans Réglages > Confidentialité. En attendant, utilise la souris."])
                    return
                }
                self.filme()
            }
        }
    }

    private func filme() {
        guard let cam = AVCaptureDevice.default(for: .video), let entree = try? AVCaptureDeviceInput(device: cam) else {
            versPage?(["t": "holo", "on": true, "camera": false, "erreur": "Je ne trouve pas de caméra. Utilise la souris."])
            return
        }
        let s = AVCaptureSession(), sortie = AVCaptureVideoDataOutput()
        s.beginConfiguration()
        if s.canSetSessionPreset(.hd1280x720) { s.sessionPreset = .hd1280x720 }
        if s.canAddInput(entree) { s.addInput(entree) }
        sortie.alwaysDiscardsLateVideoFrames = true
        sortie.setSampleBufferDelegate(self, queue: file)
        if s.canAddOutput(sortie) { s.addOutput(sortie) }
        s.commitConfiguration()
        let i = AVCaptureVideoPreviewLayer(session: s)
        i.videoGravity = .resizeAspectFill
        i.frame = fond.bounds
        i.autoresizingMask = [.layerWidthSizable, .layerHeightSizable]
        if let c = i.connection, c.isVideoMirroringSupported { c.automaticallyAdjustsVideoMirroring = false; c.isVideoMirrored = true }
        fond.layer?.addSublayer(i)
        session = s; image = i
        file.async { s.startRunning() }
        versPage?(["t": "holo", "on": true, "camera": true])
    }

    func sort() {
        guard actif else { return }
        actif = false
        if let s = session { file.async { s.stopRunning() } }
        session = nil
        image?.removeFromSuperlayer(); image = nil
        for (_, v) in videos { v.removeFromSuperview() }
        videos = [:]
        fond.removeFromSuperview(); scene.removeFromSuperview()
        versPage?(["t": "holo", "on": false])
    }

    /// Fenêtre réduite ou cachée : la caméra s'éteint, et se rallume au retour.
    func visible(_ on: Bool) {
        guard let s = session else { return }
        file.async { if on, !s.isRunning { s.startRunning() } else if !on, s.isRunning { s.stopRunning() } }
    }

    // MARK: - Les mains

    func captureOutput(_ output: AVCaptureOutput, didOutput sampleBuffer: CMSampleBuffer, from connection: AVCaptureConnection) {
        guard let px = CMSampleBufferGetImageBuffer(sampleBuffer) else { return }
        let ratio = Double(CVPixelBufferGetWidth(px)) / Double(max(1, CVPixelBufferGetHeight(px)))
        // L'image reçue n'est pas en miroir, l'image affichée l'est : on retourne donc la position.
        let miroir = !connection.isVideoMirrored
        do { try VNImageRequestHandler(cvPixelBuffer: px, orientation: .up, options: [:]).perform([demande]) } catch { return }
        let vues = demande.results ?? []
        let cotes = vues.map { $0.chirality == .left ? "g" : $0.chirality == .right ? "d" : "" }
        let mains: [[Any]] = vues.compactMap { (main: VNHumanHandPoseObservation) -> [Any]? in
            guard let pts = try? main.recognizedPoints(.all) else { return nil }
            return Holo.doigts.map { nom -> Any in
                guard let p = pts[nom], p.confidence > 0.3 else { return NSNull() }
                let x = Double(p.location.x)
                return [miroir ? 1 - x : x, 1 - Double(p.location.y)]
            }
        }
        vides = mains.isEmpty ? vides + 1 : 0
        guard vides < 3 else { return }
        DispatchQueue.main.async { if self.actif { self.versPage?(["t": "mains", "ar": ratio, "m": mains, "c": mains.count == cotes.count ? cotes : []]) } }
    }

    // MARK: - Les vidéos en direct (lecteur officiel de YouTube)

    func video(_ id: String, youtube: String, _ m: [String: Any]) {
        guard actif, videos[id] == nil, videos.count < 12, youtube.range(of: "^[A-Za-z0-9_-]{11}$", options: .regularExpression) != nil else { return }
        let c = WKWebViewConfiguration()
        c.mediaTypesRequiringUserActionForPlayback = []
        c.websiteDataStore = .nonPersistent()
        let w = WKWebView(frame: .zero, configuration: c)
        w.navigationDelegate = self
        w.uiDelegate = self
        w.wantsLayer = true
        w.layer?.cornerRadius = 15
        w.layer?.maskedCorners = [.layerMinXMaxYCorner, .layerMaxXMaxYCorner, .layerMinXMinYCorner, .layerMaxXMinYCorner]
        w.layer?.masksToBounds = true
        videos[id] = w
        scene.addSubview(w)
        place(id, m)
        w.loadHTMLString("""
        <!DOCTYPE html><meta name="referrer" content="strict-origin-when-cross-origin"><style>html,body{margin:0;height:100%;background:#04172a;overflow:hidden}iframe{border:0;width:100%;height:100%}</style>
        <iframe src="https://www.youtube-nocookie.com/embed/\(youtube)?autoplay=1&mute=1&playsinline=1&controls=0&rel=0" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin"></iframe>
        """, baseURL: URL(string: "https://9rdpyn246y-collab.github.io/azur-mac/"))
    }

    func place(_ id: String, _ m: [String: Any]) {
        func n(_ k: String) -> CGFloat { CGFloat((m[k] as? NSNumber)?.doubleValue ?? 0) }
        guard let v = videos[id] else { return }
        v.frame = NSRect(x: n("x"), y: n("y"), width: max(20, n("w")), height: max(20, n("h")))
        v.layer?.zPosition = n("z")
    }

    func finVideo(_ id: String) { videos.removeValue(forKey: id)?.removeFromSuperview() }

    /// Le lecteur reste dans son cadre : aucune autre page, aucune nouvelle fenêtre.
    func webView(_ webView: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let h = a.request.url?.host ?? ""
        if a.targetFrame?.isMainFrame == true { decisionHandler(h == "9rdpyn246y-collab.github.io" && a.navigationType == .other ? .allow : .cancel); return }
        let ok = ["youtube-nocookie.com", "youtube.com", "google.com", "doubleclick.net"].contains { h == $0 || h.hasSuffix("." + $0) } || a.request.url?.scheme == "about"
        decisionHandler(a.targetFrame != nil && ok ? .allow : .cancel)
    }
}
