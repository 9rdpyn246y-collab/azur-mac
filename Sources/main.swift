// Azur Mac — l'interface graphique de Claude : une sphère bleue qui parle, écoute et agit sur le Mac via Claude Code.
import Cocoa
import WebKit
import Carbon.HIToolbox
import UserNotifications

let appName = "Azur Mac"
let dureeIntro = 5.3
/// « --test <dossier> » : l'app joue une fausse conversation, enregistre des captures et se ferme (utilisé par GitHub).
let test: String? = CommandLine.arguments.firstIndex(of: "--test").flatMap { CommandLine.arguments.count > $0 + 1 ? CommandLine.arguments[$0 + 1] : nil }

/// Sert les fichiers de l'interface, rangés dans l'app, à l'adresse azur://app/…
final class Fichiers: NSObject, WKURLSchemeHandler {
    let base = Bundle.main.resourceURL!.appendingPathComponent("web").standardizedFileURL
    func webView(_ webView: WKWebView, start tache: WKURLSchemeTask) {
        guard let url = tache.request.url else { return }
        let f = base.appendingPathComponent(url.path == "/" || url.path.isEmpty ? "index.html" : url.path).standardizedFileURL
        guard f.path.hasPrefix(base.path + "/"), let d = try? Data(contentsOf: f) else { tache.didFailWithError(URLError(.fileDoesNotExist)); return }
        let type = ["html": "text/html", "js": "text/javascript", "css": "text/css"][f.pathExtension] ?? "text/plain"
        tache.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: nil,
                                         headerFields: ["Content-Type": type + "; charset=utf-8", "Content-Length": "\(d.count)"])!)
        tache.didReceive(d)
        tache.didFinish()
    }
    func webView(_ webView: WKWebView, stop tache: WKURLSchemeTask) {}
}

/// Une fenêtre sans bord peut quand même recevoir le clavier.
final class Panneau: NSPanel { override var canBecomeKey: Bool { true } }

final class AppDelegate: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKScriptMessageHandler, UNUserNotificationCenterDelegate {
    var window: NSWindow!
    var web: WKWebView!
    var sphere: Panneau?
    var barre: NSStatusItem!
    var cerveau: Cerveau!
    let voix = Voix()
    let holo = Holo()
    let nuit = NSColor(srgbRed: 5 / 255, green: 8 / 255, blue: 13 / 255, alpha: 1)
    var raccourci: EventHotKeyRef?
    var eveil: NSObjectProtocol?
    var journal: [String] = []

    func applicationDidFinishLaunching(_ notification: Notification) {
        let consigne = (try? String(contentsOf: Bundle.main.resourceURL!.appendingPathComponent("web/consigne.txt"), encoding: .utf8)) ?? ""
        cerveau = Cerveau(consigne: consigne, force: test == nil ? nil : ProcessInfo.processInfo.environment["AZUR_FAUX_CLAUDE"])
        cerveau.versPage = { [weak self] in self?.dis($0) }
        voix.versPage = { [weak self] in self?.dis($0) }
        holo.versPage = { [weak self] in self?.dis($0) }

        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(Fichiers(), forURLScheme: "azur")
        config.userContentController.add(self, name: "azur")
        if test != nil { config.websiteDataStore = .nonPersistent() }
        web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1240, height: 780), configuration: config)
        web.navigationDelegate = self
        web.autoresizingMask = [.width, .height]
        web.setValue(false, forKey: "drawsBackground")   // fond transparent, pour le mode sphère

        window = NSWindow(contentRect: web.frame, styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = appName
        window.titleVisibility = .hidden
        window.titlebarAppearsTransparent = true
        window.appearance = NSAppearance(named: .darkAqua)   // choix de Marc : Azur est toujours sombre
        window.backgroundColor = nuit
        window.minSize = NSSize(width: 420, height: 560)
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.contentView!.addSubview(web)
        web.frame = window.contentView!.bounds
        window.center()
        if test == nil { window.setFrameAutosaveName("AzurMacFenetre") }
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        web.load(URLRequest(url: URL(string: "azur://app/index.html")!))

        menus()
        barreDuHaut()
        if test == nil {
            poseRaccourci()
            garde(UserDefaults.standard.object(forKey: "AzurEveil") as? Bool ?? true)
            UNUserNotificationCenter.current().delegate = self
            DispatchQueue.main.asyncAfter(deadline: .now() + dureeIntro + 1) { MarcUpdater.check(userInitiated: false) }
        } else { essai() }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { false }
    func applicationWillTerminate(_ notification: Notification) { holo.sort(); cerveau.ferme() }
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool { ouvre(); return true }

    // MARK: - Dialogue avec la page

    func dis(_ m: [String: Any]) {
        guard let d = try? JSONSerialization.data(withJSONObject: m) else { return }
        if test != nil { journal.append(m["t"] as? String ?? "") }
        web.callAsyncJavaScript("Azur.recois(JSON.parse(m))", arguments: ["m": String(decoding: d, as: UTF8.self)], in: nil, in: .page, completionHandler: nil)
    }

    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let m = message.body as? [String: Any], let a = m["a"] as? String else { return }
        let texte = m["texte"] as? String ?? ""
        switch a {
        case "pret", "verifie": cerveau.verifie()
        case "envoie":
            if test == nil { UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { _, _ in } }
            cerveau.envoie(texte)
        case "reponse": if let id = m["id"] as? String { cerveau.reponds(id, ok: m["ok"] as? Bool ?? false, toujours: m["toujours"] as? Bool ?? false) }
        case "stop": cerveau.stop()
        case "holo": modeHolo(m["on"] as? Bool ?? false)
        case "video": holo.video(m["id"] as? String ?? "", youtube: m["yt"] as? String ?? "", m)
        case "videoPlace": holo.place(m["id"] as? String ?? "", m)
        case "videoFin": holo.finVideo(m["id"] as? String ?? "")
        case "systeme": dis(Mac.systeme())
        case "recents": DispatchQueue.global().async { let l = Mac.recents(); DispatchQueue.main.async { self.dis(l) } }
        case "memoire": dis(Mac.memoire())
        case "montre": if let u = Mac.fichier(texte) { NSWorkspace.shared.activateFileViewerSelecting([u]) }
        case "nouveau": cerveau.nouvelle()
        case "parle": if test == nil { voix.parle(texte) }
        case "silence": voix.silence()
        case "ecoute": voix.ecoute()
        case "ecouteFin": voix.arrete(jeter: m["jeter"] as? Bool ?? false)
        case "notif": previens(texte)
        case "sphere": enSphere(m["on"] as? Bool ?? false)
        case "taille": tailleSphere(m["grand"] as? Bool ?? false)
        case "bouge":
            if let s = sphere, let x = (m["dx"] as? NSNumber)?.doubleValue, let y = (m["dy"] as? NSNumber)?.doubleValue {
                s.setFrameOrigin(NSPoint(x: s.frame.minX + x, y: s.frame.minY - y))
            }
        case "lien": if let u = URL(string: m["url"] as? String ?? ""), ["http", "https"].contains(u.scheme ?? "") { NSWorkspace.shared.open(u) }
        case "terminal":
            NSPasteboard.general.clearContents()
            NSPasteboard.general.setString(cerveau.manque, forType: .string)
            NSWorkspace.shared.open(URL(fileURLWithPath: "/System/Applications/Utilities/Terminal.app"))
        default: break
        }
    }

    /// La page ne quitte jamais l'interface de l'app.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.scheme == "azur" ? .allow : .cancel)
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    // MARK: - Mode Holo

    @objc func basculeHolo() { if sphere != nil { ouvre() }; modeHolo(!holo.actif) }
    func modeHolo(_ on: Bool) {
        if on { holo.entre(dans: window.contentView!, sous: web, camera: test == nil) } else { holo.sort() }
    }
    func windowDidChangeOcclusionState(_ notification: Notification) { holo.visible(window.occlusionState.contains(.visible)) }

    // MARK: - Mode sphère : seulement la sphère, au-dessus des autres fenêtres

    @objc func basculeSphere() { enSphere(sphere == nil) }

    func enSphere(_ on: Bool) {
        if on {
            guard sphere == nil else { return }
            holo.sort()
            let ecran = (window.screen ?? NSScreen.main)?.visibleFrame ?? .zero
            let p = Panneau(contentRect: NSRect(x: ecran.maxX - 210, y: ecran.minY + 20, width: 190, height: 190),
                            styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
            p.isOpaque = false
            p.backgroundColor = .clear
            p.hasShadow = false
            p.level = .floating
            p.hidesOnDeactivate = false
            p.isReleasedWhenClosed = false
            p.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
            sphere = p
            deplace(vers: p)
            window.orderOut(nil)
            p.orderFrontRegardless()
        } else if let p = sphere {
            sphere = nil
            deplace(vers: window)
            p.orderOut(nil)
            window.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
        }
        dis(["t": "sphere", "on": on])
    }
    private func deplace(vers w: NSWindow) {
        web.removeFromSuperview()
        w.contentView!.addSubview(web)
        web.frame = w.contentView!.bounds
    }
    /// La fenêtre s'agrandit vers le haut et la gauche pour la bulle ; la sphère ne bouge pas.
    private func tailleSphere(_ grand: Bool) {
        guard let s = sphere else { return }
        let w: CGFloat = grand ? 470 : 190, h: CGFloat = grand ? 370 : 190
        s.setFrame(NSRect(x: s.frame.maxX - w, y: s.frame.minY, width: w, height: h), display: true)
    }

    // MARK: - Ouvrir, notifications, raccourci

    @objc func ouvre() {
        if sphere != nil { enSphere(false) }
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        dis(["t": "champ"])
    }

    func previens(_ t: String) {
        guard test == nil, !NSApp.isActive, !t.isEmpty else { return }
        let c = UNMutableNotificationContent()
        c.title = "Azur"
        c.body = String(t.prefix(220))
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: UUID().uuidString, content: c, trigger: nil))
    }
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler done: @escaping () -> Void) {
        DispatchQueue.main.async { self.ouvre(); done() }
    }

    /// ⌥⇧J ouvre Azur depuis n'importe quelle app.
    func poseRaccourci() {
        var type = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
        InstallEventHandler(GetApplicationEventTarget(), { _, _, _ in
            DispatchQueue.main.async { (NSApp.delegate as? AppDelegate)?.ouvre() }
            return noErr
        }, 1, &type, nil, nil)
        RegisterEventHotKey(UInt32(kVK_ANSI_J), UInt32(optionKey | shiftKey), EventHotKeyID(signature: 0x415A5552, id: 1), GetApplicationEventTarget(), 0, &raccourci)
    }

    // MARK: - Garder le Mac éveillé

    /// Tant qu'Azur est ouvert, ni l'écran ni le Mac ne se mettent en veille tout seuls. macOS lève le blocage à la fermeture de l'app.
    func garde(_ on: Bool) {
        if on, eveil == nil {
            eveil = ProcessInfo.processInfo.beginActivity(options: [.userInitiated, .idleSystemSleepDisabled, .idleDisplaySleepDisabled],
                                                          reason: "Azur Mac est ouvert")
        } else if !on, let e = eveil {
            ProcessInfo.processInfo.endActivity(e)
            eveil = nil
        }
    }
    @objc func basculeEveil(_ sender: NSMenuItem) {
        garde(eveil == nil)
        UserDefaults.standard.set(eveil != nil, forKey: "AzurEveil")
    }
    /// La coche du menu suit l'état réel.
    @objc func validateMenuItem(_ item: NSMenuItem) -> Bool {
        if item.action == #selector(basculeEveil(_:)) { item.state = eveil == nil ? .off : .on }
        return true
    }

    // MARK: - Menus

    func barreDuHaut() {
        barre = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        let image = NSImage(systemSymbolName: "circle.hexagongrid.fill", accessibilityDescription: appName)
        image?.isTemplate = true
        barre.button?.image = image
        let m = NSMenu()
        m.addItem(withTitle: "Ouvrir Azur (⌥⇧J)", action: #selector(ouvre), keyEquivalent: "")
        m.addItem(withTitle: "Mode sphère", action: #selector(basculeSphere), keyEquivalent: "")
        m.addItem(.separator())
        m.addItem(withTitle: "Garder le Mac éveillé", action: #selector(basculeEveil(_:)), keyEquivalent: "")
        m.addItem(.separator())
        m.addItem(withTitle: "Quitter Azur Mac", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "")
        barre.menu = m
    }

    @objc func checkForUpdatesManually() { MarcUpdater.check(userInitiated: true) }
    @objc func ouvreDossier() { NSWorkspace.shared.open(Cerveau.dossier) }

    func menus() {
        let barre = NSMenu()
        func menu(_ titre: String, _ remplis: (NSMenu) -> Void) {
            let item = NSMenuItem(), m = NSMenu(title: titre)
            remplis(m); item.submenu = m; barre.addItem(item)
        }
        menu(appName) { m in
            m.addItem(withTitle: "À propos d'Azur Mac", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
            m.addItem(withTitle: "Rechercher des mises à jour…", action: #selector(checkForUpdatesManually), keyEquivalent: "")
            m.addItem(.separator())
            m.addItem(withTitle: "Ouvrir le dossier d'Azur", action: #selector(ouvreDossier), keyEquivalent: "")
            m.addItem(.separator())
            m.addItem(withTitle: "Masquer Azur Mac", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
            m.addItem(withTitle: "Quitter Azur Mac", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        }
        menu("Édition") { m in
            m.addItem(withTitle: "Annuler", action: Selector(("undo:")), keyEquivalent: "z")
            m.addItem(withTitle: "Rétablir", action: Selector(("redo:")), keyEquivalent: "Z")
            m.addItem(.separator())
            m.addItem(withTitle: "Couper", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
            m.addItem(withTitle: "Copier", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
            m.addItem(withTitle: "Coller", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
            m.addItem(withTitle: "Tout sélectionner", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        }
        menu("Fenêtre") { m in
            let s = m.addItem(withTitle: "Mode sphère", action: #selector(basculeSphere), keyEquivalent: "m")
            s.keyEquivalentModifierMask = [.command, .shift]
            let h = m.addItem(withTitle: "Mode Holo", action: #selector(basculeHolo), keyEquivalent: "h")
            h.keyEquivalentModifierMask = [.command, .shift]
            let p = m.addItem(withTitle: "Plein écran", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
            p.keyEquivalentModifierMask = [.command, .control]
            m.addItem(withTitle: "Réduire", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
            m.addItem(withTitle: "Fermer", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        }
        NSApp.mainMenu = barre
    }

    // MARK: - Essai automatique (GitHub)

    private func essai() {
        func dans(_ s: Double, _ f: @escaping () -> Void) { DispatchQueue.main.asyncAfter(deadline: .now() + s, execute: f) }
        dans(4) { self.photo("1-intro") }
        dans(9) { self.photo("2-accueil"); self.dis(["t": "demande", "texte": "Range mon bureau"]) }
        dans(14) { self.photo("3-accord"); self.web.evaluateJavaScript("document.querySelector('.perm .oui').click()", completionHandler: nil) }
        dans(20) { self.photo("4-reponse") }
        dans(22) { self.enSphere(true) }
        dans(25) { self.photo("5-sphere"); self.enSphere(false) }
        dans(28) {
            self.web.evaluateJavaScript("JSON.stringify({tour:turns.length,rep:(turns.at(-1)||{}).a,viz:document.querySelectorAll('#now .viz').length,mini,intro:!!document.getElementById('nom')})") { r, e in
                let s = (r as? String) ?? "ERREUR \(String(describing: e))"
                try? (s + "\n" + self.journal.joined(separator: " ")).write(toFile: test! + "/resultat.txt", atomically: true, encoding: .utf8)
                self.cerveau.ferme()
                self.web.evaluateJavaScript("void demo(5)", completionHandler: nil)
                DispatchQueue.main.asyncAfter(deadline: .now() + 4) { self.photo("6-demo") }
                DispatchQueue.main.asyncAfter(deadline: .now() + 5) { self.web.evaluateJavaScript("finDemo('')", completionHandler: nil); self.modeHolo(true) }
                DispatchQueue.main.asyncAfter(deadline: .now() + 6.5) { self.web.evaluateJavaScript("OBJ.globe();OBJ.mac();camOuvre(CAMS[0]);ranger()", completionHandler: nil) }
                DispatchQueue.main.asyncAfter(deadline: .now() + 14) { self.photo("7-holo") }
                DispatchQueue.main.asyncAfter(deadline: .now() + 16) {
                    exit(s.contains("\"tour\":1") && s.contains("\"viz\":2") && s.contains("\"mini\":false") ? 0 : 1)
                }
            }
        }
    }
    private func photo(_ nom: String) {
        web.takeSnapshot(with: nil) { i, _ in
            guard let t = i?.tiffRepresentation, let p = NSBitmapImageRep(data: t)?.representation(using: .png, properties: [:]) else { return }
            try? p.write(to: URL(fileURLWithPath: test! + "/\(nom).png"))
        }
    }
}

let app = NSApplication.shared
let delegue = AppDelegate()
app.delegate = delegue
app.setActivationPolicy(.regular)
app.run()
