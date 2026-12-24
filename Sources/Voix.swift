// Voix — Azur parle (voix du Mac) et écoute (reconnaissance vocale d'Apple, sur le Mac quand c'est possible).
import AVFoundation
import Speech

final class Voix: NSObject, AVSpeechSynthesizerDelegate {
    var versPage: (([String: Any]) -> Void)?
    private let synthe = AVSpeechSynthesizer()
    private var moteur: AVAudioEngine?
    private var requete: SFSpeechAudioBufferRecognitionRequest?
    private var tache: SFSpeechRecognitionTask?
    private var minuteur: Timer?
    private var texte = ""
    private var enCours = false

    override init() { super.init(); synthe.delegate = self }

    /// La meilleure voix française installée (les voix « premium » se téléchargent dans Réglages > Accessibilité > Contenu énoncé).
    private lazy var voix: AVSpeechSynthesisVoice? = AVSpeechSynthesisVoice.speechVoices()
        .filter { $0.language == "fr-FR" }.max { $0.quality.rawValue < $1.quality.rawValue } ?? AVSpeechSynthesisVoice(language: "fr-FR")

    func parle(_ t: String) {
        silence()
        let u = AVSpeechUtterance(string: String(t.prefix(1500)))
        u.voice = voix
        synthe.speak(u)
    }
    func silence() { if synthe.isSpeaking { synthe.stopSpeaking(at: .immediate) } }
    private func dit(_ on: Bool) { DispatchQueue.main.async { self.versPage?(["t": "voix", "on": on]) } }
    func speechSynthesizer(_ s: AVSpeechSynthesizer, didStart u: AVSpeechUtterance) { dit(true) }
    func speechSynthesizer(_ s: AVSpeechSynthesizer, didFinish u: AVSpeechUtterance) { dit(false) }
    func speechSynthesizer(_ s: AVSpeechSynthesizer, didCancel u: AVSpeechUtterance) { dit(false) }

    func ecoute() {
        guard !enCours else { return }
        SFSpeechRecognizer.requestAuthorization { st in
            DispatchQueue.main.async {
                guard st == .authorized else { self.fini("Autorise la reconnaissance vocale pour Azur Mac dans Réglages > Confidentialité."); return }
                AVCaptureDevice.requestAccess(for: .audio) { ok in
                    DispatchQueue.main.async { ok ? self.demarre() : self.fini("Autorise le micro pour Azur Mac dans Réglages > Confidentialité.") }
                }
            }
        }
    }

    private func demarre() {
        guard !enCours else { return }
        guard let rec = SFSpeechRecognizer(locale: Locale(identifier: "fr-FR")), rec.isAvailable else { fini("La reconnaissance vocale n'est pas disponible."); return }
        let r = SFSpeechAudioBufferRecognitionRequest(), m = AVAudioEngine()
        r.shouldReportPartialResults = true
        if rec.supportsOnDeviceRecognition { r.requiresOnDeviceRecognition = true }
        let format = m.inputNode.outputFormat(forBus: 0)
        guard format.sampleRate > 0, format.channelCount > 0 else { fini("Je ne trouve pas de micro."); return }
        m.inputNode.installTap(onBus: 0, bufferSize: 1024, format: format) { b, _ in r.append(b) }
        m.prepare()
        do { try m.start() } catch { m.inputNode.removeTap(onBus: 0); fini("Le micro n'a pas démarré."); return }
        moteur = m; requete = r; texte = ""; enCours = true
        versPage?(["t": "dictee", "etat": "debut"])
        attends(8)
        tache = rec.recognitionTask(with: r) { [weak self] res, err in
            DispatchQueue.main.async {
                guard let self = self, self.enCours, self.requete === r else { return }
                if let t = res?.bestTranscription.formattedString, !t.isEmpty, t != self.texte {
                    self.texte = t
                    self.versPage?(["t": "dictee", "etat": "texte", "texte": t])
                    self.attends(1.6)   // un silence de 1,6 s : la phrase est finie
                }
                if err != nil || res?.isFinal == true { self.fini(nil) }
            }
        }
    }

    private func attends(_ s: Double) {
        minuteur?.invalidate()
        minuteur = Timer.scheduledTimer(withTimeInterval: s, repeats: false) { [weak self] _ in self?.fini(nil) }
    }

    func arrete(jeter: Bool) { guard enCours else { return }; if jeter { texte = "" }; fini(nil) }

    private func fini(_ erreur: String?) {
        minuteur?.invalidate(); minuteur = nil
        moteur?.stop(); moteur?.inputNode.removeTap(onBus: 0); moteur = nil
        requete?.endAudio(); requete = nil
        tache?.cancel(); tache = nil
        enCours = false
        versPage?(["t": "dictee", "etat": "fin", "texte": texte, "erreur": erreur ?? ""])
        texte = ""
    }
}
