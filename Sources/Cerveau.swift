// Cerveau — fait tourner Claude Code (la commande « claude ») et échange avec lui en JSON, une ligne par message.
// Claude Code demande l'accord de l'utilisateur avant chaque action sensible : la demande est montrée dans la page.
import Cocoa

final class Cerveau {
    /// Messages pour la page (déjà au bon format).
    var versPage: (([String: Any]) -> Void)?

    static let installation = "curl -fsSL https://claude.ai/install.sh | bash"
    static let connexion = "claude auth login"

    private var process: Process?
    private var entree: FileHandle?
    private var tampon = Data()
    private var erreurs = ""
    private var accords: [String: [String: Any]] = [:]   // demandes en attente, gardées ici : la page ne renvoie que oui ou non
    private(set) var manque = Cerveau.installation
    private var chemin: String?
    private var cheminShell = ""
    private let consigne: String
    private let force: String?       // faux Claude Code, pour les tests seulement
    private let file = DispatchQueue(label: "azur.cerveau")
    private var session: String? {
        get { force == nil ? UserDefaults.standard.string(forKey: "AzurSession") : nil }
        set { if force == nil { UserDefaults.standard.set(newValue, forKey: "AzurSession") } }
    }

    init(consigne: String, force: String? = nil) {
        self.consigne = consigne
        self.force = force
    }

    /// Dossier de travail d'Azur : ce qu'il crée va ici par défaut.
    static var dossier: URL {
        let d = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Azur")
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }

    // MARK: - Trouver Claude Code et vérifier la connexion

    func verifie() {
        file.async { [self] in
            if cheminShell.isEmpty { cheminShell = Cerveau.pathDuShell() }
            chemin = force ?? cherche()
            guard let c = chemin else { etat("absent", Cerveau.installation); return }
            if force != nil { etat(nil, ""); return }
            let (_, sortie) = Cerveau.lance(c, ["auth", "status"], env: environnement(), delai: 20)
            let json = (try? JSONSerialization.jsonObject(with: Data(sortie.utf8))) as? [String: Any]
            if json?["loggedIn"] as? Bool == false { etat("connexion", Cerveau.connexion) } else { etat(nil, "") }
        }
    }

    private func etat(_ cause: String?, _ commande: String) {
        manque = commande
        envoiePage(["t": "etat", "ok": cause == nil, "cause": cause ?? "", "commande": commande])
    }

    private func cherche() -> String? {
        let h = NSHomeDirectory()
        var lieux = ["\(h)/.local/bin", "/opt/homebrew/bin", "/usr/local/bin", "\(h)/.claude/local", "\(h)/.npm-global/bin", "\(h)/.bun/bin"]
        lieux += cheminShell.split(separator: ":").map(String.init)
        return lieux.map { $0 + "/claude" }.first { FileManager.default.isExecutableFile(atPath: $0) }
    }

    /// Une app ouverte depuis le Finder ne connaît pas le PATH du Terminal : on le demande au shell.
    private static func pathDuShell() -> String {
        let shell = ProcessInfo.processInfo.environment["SHELL"] ?? "/bin/zsh"
        let (_, s) = lance(shell, ["-lic", "printf '<<%s>>' \"$PATH\""], env: ProcessInfo.processInfo.environment, delai: 8)
        guard let a = s.range(of: "<<"), let b = s.range(of: ">>", range: a.upperBound..<s.endIndex) else { return "" }
        return String(s[a.upperBound..<b.lowerBound])
    }

    private func environnement() -> [String: String] {
        var e = ProcessInfo.processInfo.environment
        let base = "\(NSHomeDirectory())/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
        e["PATH"] = cheminShell.isEmpty ? base : cheminShell + ":" + base
        return e
    }

    /// Lance une petite commande et rend sa sortie. La commande est arrêtée si elle dépasse le délai.
    private static func lance(_ exe: String, _ args: [String], env: [String: String], delai: Double) -> (Int32, String) {
        let p = Process(), sortie = Pipe()
        p.executableURL = URL(fileURLWithPath: exe)
        p.arguments = args
        p.environment = env
        p.standardOutput = sortie
        p.standardError = FileHandle.nullDevice
        p.standardInput = FileHandle.nullDevice
        do { try p.run() } catch { return (-1, "") }
        let stop = DispatchWorkItem { if p.isRunning { p.terminate() } }
        DispatchQueue.global().asyncAfter(deadline: .now() + delai, execute: stop)
        let d = sortie.fileHandleForReading.readDataToEndOfFile()
        p.waitUntilExit()
        stop.cancel()
        return (p.terminationStatus, String(decoding: d, as: UTF8.self))
    }

    // MARK: - Conversation

    func envoie(_ texte: String) {
        file.async { [self] in
            if process?.isRunning != true { guard demarre() else { return } }
            let f = DateFormatter()
            f.locale = Locale(identifier: "fr_FR")
            f.dateFormat = "EEEE d MMMM yyyy, HH:mm"
            ecris(["type": "user", "session_id": "", "parent_tool_use_id": NSNull(),
                   "message": ["role": "user", "content": "\(texte)\n\n[Moment : \(f.string(from: Date()))]"]])
        }
    }

    private func demarre() -> Bool {
        guard let c = chemin else { envoiePage(["t": "mort", "erreur": "Claude Code n'est pas installé."]); return false }
        let maison = NSHomeDirectory()
        // Lire ses dossiers habituels et chercher sur le web : sans question. Les secrets : jamais. Le reste : on demande.
        let reglages: [String: Any] = ["permissions": [
            "allow": ["WebSearch", "Edit(~/Azur/memoire.md)"],   // la mémoire d'Azur s'écrit sans question
            "deny": ["Read(~/.ssh/**)", "Read(~/.aws/**)", "Read(~/.gnupg/**)", "Read(~/.config/gh/**)", "Read(~/.netrc)",
                     "Read(~/Library/Keychains/**)", "Read(~/Library/Cookies/**)", "Read(~/.claude/.credentials.json)", "Read(**/.env)"]
        ]]
        let json = (try? JSONSerialization.data(withJSONObject: reglages)).map { String(decoding: $0, as: UTF8.self) } ?? "{}"
        var args = ["-p", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose", "--include-partial-messages",
                    "--permission-prompt-tool", "stdio", "--permission-mode", "manual", "--setting-sources", "", "--settings", json,
                    "--disallowedTools", "AskUserQuestion,EnterPlanMode,ExitPlanMode,EnterWorktree,CronCreate,ScheduleWakeup",
                    "--append-system-prompt", consigne]
        for d in ["Desktop", "Documents", "Downloads"] { args += ["--add-dir", "\(maison)/\(d)"] }
        let reprise = session
        if let s = reprise { args += ["--resume", s] }

        let p = Process(), e = Pipe(), s = Pipe(), err = Pipe()
        p.executableURL = URL(fileURLWithPath: c)
        p.arguments = args
        p.environment = environnement()
        p.currentDirectoryURL = Cerveau.dossier
        p.standardInput = e; p.standardOutput = s; p.standardError = err
        tampon = Data(); erreurs = ""; accords = [:]
        s.fileHandleForReading.readabilityHandler = { [weak self] h in
            let d = h.availableData
            if d.isEmpty { h.readabilityHandler = nil; return }
            self?.file.async { if self?.process === p { self?.recois(d) } }
        }
        err.fileHandleForReading.readabilityHandler = { [weak self] h in
            let d = h.availableData
            if d.isEmpty { h.readabilityHandler = nil; return }
            self?.file.async { self?.erreurs = String(((self?.erreurs ?? "") + String(decoding: d, as: UTF8.self)).suffix(600)) }
        }
        p.terminationHandler = { [weak self] fini in
            self?.file.asyncAfter(deadline: .now() + 0.3) {
                guard let self = self, self.process === fini else { return }
                self.process = nil; self.entree = nil
                // Une ancienne conversation introuvable ne doit pas bloquer : on repart à neuf la prochaine fois.
                if fini.terminationStatus != 0, reprise != nil { self.session = nil }
                let detail = self.erreurs.trimmingCharacters(in: .whitespacesAndNewlines)
                self.envoiePage(["t": "mort", "erreur": detail.isEmpty ? "" : "Claude Code s'est arrêté : \(detail.prefix(200))"])
            }
        }
        do { try p.run() } catch { envoiePage(["t": "mort", "erreur": "Claude Code n'a pas démarré."]); return false }
        process = p
        entree = e.fileHandleForWriting
        return true
    }

    private func recois(_ d: Data) {
        tampon.append(d)
        while let i = tampon.firstIndex(of: 10) {
            let ligne = Data(tampon[tampon.startIndex..<i])
            tampon = Data(tampon[tampon.index(after: i)...])
            guard let o = (try? JSONSerialization.jsonObject(with: ligne)) as? [String: Any], let type = o["type"] as? String else { continue }
            switch type {
            case "control_request": demande(o)
            case "control_cancel_request":
                if let id = o["request_id"] as? String { accords[id] = nil; envoiePage(["t": "annule", "id": id]) }
            case "stream_event", "assistant", "user", "result":
                if type == "result", let s = o["session_id"] as? String, o["is_error"] as? Bool != true { session = s }
                envoiePage(["t": "cli", "o": o])
            default: break
            }
        }
    }

    // MARK: - Accords

    private func demande(_ o: [String: Any]) {
        guard let id = o["request_id"] as? String, let r = o["request"] as? [String: Any] else { return }
        guard r["subtype"] as? String == "can_use_tool" else {
            ecris(["type": "control_response", "response": ["subtype": "error", "request_id": id, "error": "Non pris en charge"]])
            return
        }
        accords[id] = r
        envoiePage(["t": "accord", "id": id, "outil": r["tool_name"] as? String ?? "", "input": r["input"] ?? [:], "toujours": !regles(r).isEmpty])
    }

    /// « Toujours » n'autorise que cette règle précise, et seulement jusqu'à la fermeture de l'app.
    private func regles(_ r: [String: Any]) -> [[String: Any]] {
        ((r["permission_suggestions"] as? [[String: Any]]) ?? []).filter { $0["type"] as? String == "addRules" && $0["behavior"] as? String == "allow" }
            .map { var x = $0; x["destination"] = "session"; return x }
    }

    func reponds(_ id: String, ok: Bool, toujours: Bool) {
        file.async { [self] in
            guard let r = accords.removeValue(forKey: id) else { return }
            var rep: [String: Any] = ok ? ["behavior": "allow", "updatedInput": r["input"] ?? [:]]
                : ["behavior": "deny", "message": "L'utilisateur a refusé cette action. Ne la refais pas autrement : dis-lui ce qui n'a pas été fait."]
            if ok && toujours { rep["updatedPermissions"] = regles(r) }
            ecris(["type": "control_response", "response": ["subtype": "success", "request_id": id, "response": rep]])
        }
    }

    func stop() {
        file.async { [self] in
            accords = [:]
            guard let p = process, p.isRunning else { envoiePage(["t": "mort", "erreur": ""]); return }
            ecris(["type": "control_request", "request_id": UUID().uuidString, "request": ["subtype": "interrupt"]])
        }
    }

    func nouvelle() { file.async { [self] in session = nil; ferme() } }

    /// Arrêt net, à la fermeture de l'app.
    func ferme() {
        let p = process
        process = nil; entree = nil; accords = [:]
        if p?.isRunning == true { p?.terminate() }
    }

    private func ecris(_ o: [String: Any]) {
        guard let e = entree, var d = try? JSONSerialization.data(withJSONObject: o) else { return }
        d.append(10)
        try? e.write(contentsOf: d)
    }

    private func envoiePage(_ m: [String: Any]) { DispatchQueue.main.async { self.versPage?(m) } }
}
