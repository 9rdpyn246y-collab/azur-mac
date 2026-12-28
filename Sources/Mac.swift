// Mac — ce que montrent les fenêtres « Ton Mac », « Téléchargements » et « Ma mémoire ». Lecture seulement.
import Foundation
import IOKit.ps

enum Mac {
    private static var avant: (Double, Double)?

    /// Occupation du processeur depuis la dernière mesure, en %.
    private static func processeur() -> Double {
        var i = host_cpu_load_info()
        var n = mach_msg_type_number_t(MemoryLayout<host_cpu_load_info_data_t>.size / MemoryLayout<integer_t>.size)
        let r = withUnsafeMutablePointer(to: &i) { p in
            p.withMemoryRebound(to: integer_t.self, capacity: Int(n)) { host_statistics(mach_host_self(), HOST_CPU_LOAD_INFO, $0, &n) }
        }
        guard r == KERN_SUCCESS else { return 0 }
        let t = i.cpu_ticks, repos = Double(t.2), total = Double(t.0) + Double(t.1) + Double(t.2) + Double(t.3)
        defer { avant = (repos, total) }
        let (r0, t0) = avant ?? (0, 0)
        return total > t0 ? max(0, min(100, 100 * (1 - (repos - r0) / (total - t0)))) : 0
    }

    private static func memoireVive() -> Double {
        var i = vm_statistics64()
        var n = mach_msg_type_number_t(MemoryLayout<vm_statistics64_data_t>.size / MemoryLayout<integer_t>.size)
        let r = withUnsafeMutablePointer(to: &i) { p in
            p.withMemoryRebound(to: integer_t.self, capacity: Int(n)) { host_statistics64(mach_host_self(), HOST_VM_INFO64, $0, &n) }
        }
        guard r == KERN_SUCCESS else { return 0 }
        let pages = Double(i.active_count) + Double(i.wire_count) + Double(i.compressor_page_count)
        return min(100, 100 * pages * Double(getpagesize()) / Double(ProcessInfo.processInfo.physicalMemory))
    }

    static func systeme() -> [String: Any] {
        var m: [String: Any] = ["t": "systeme", "cpu": processeur(), "mem": memoireVive(), "disque": 0]
        let maison = URL(fileURLWithPath: NSHomeDirectory())
        if let v = try? maison.resourceValues(forKeys: [.volumeAvailableCapacityForImportantUsageKey, .volumeTotalCapacityKey]),
           let libre = v.volumeAvailableCapacityForImportantUsage, let total = v.volumeTotalCapacity, total > 0 {
            m["disque"] = 100 * (1 - Double(libre) / Double(total))
            m["libre"] = Int(libre / 1_000_000_000)
        }
        if let info = IOPSCopyPowerSourcesInfo()?.takeRetainedValue(), let l = IOPSCopyPowerSourcesList(info)?.takeRetainedValue() as? [CFTypeRef] {
            for s in l {
                guard let d = IOPSGetPowerSourceDescription(info, s)?.takeUnretainedValue() as? [String: Any],
                      let c = d[kIOPSCurrentCapacityKey] as? Int, let x = d[kIOPSMaxCapacityKey] as? Int, x > 0 else { continue }
                m["batterie"] = 100 * Double(c) / Double(x)
                m["charge"] = d[kIOPSIsChargingKey] as? Bool ?? false
            }
        }
        return m
    }

    private static var telechargements: URL { FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Downloads") }

    static func recents() -> [String: Any] {
        let cles: [URLResourceKey] = [.contentModificationDateKey, .fileSizeKey, .isDirectoryKey]
        guard let l = try? FileManager.default.contentsOfDirectory(at: telechargements, includingPropertiesForKeys: cles, options: .skipsHiddenFiles) else {
            return ["t": "recents", "l": [], "erreur": "Je n'ai pas accès à tes téléchargements."]
        }
        let f = RelativeDateTimeFormatter(), o = ByteCountFormatter()
        f.locale = Locale(identifier: "fr_FR")
        let dates = l.map { u -> (URL, URLResourceValues?) in (u, try? u.resourceValues(forKeys: Set(cles))) }
            .sorted { ($0.1?.contentModificationDate ?? .distantPast) > ($1.1?.contentModificationDate ?? .distantPast) }.prefix(12)
        return ["t": "recents", "l": dates.map { u, v -> [String: Any] in
            ["nom": u.lastPathComponent, "taille": v?.isDirectory == true ? "dossier" : o.string(fromByteCount: Int64(v?.fileSize ?? 0)),
             "quand": f.localizedString(for: v?.contentModificationDate ?? Date(), relativeTo: Date())]
        }]
    }

    /// Le fichier demandé, seulement s'il est directement dans Téléchargements.
    static func fichier(_ nom: String) -> URL? {
        guard !nom.isEmpty, !nom.contains("/"), nom != "..", nom != "." else { return nil }
        let u = telechargements.appendingPathComponent(nom)
        return FileManager.default.fileExists(atPath: u.path) ? u : nil
    }

    static func memoire() -> [String: Any] {
        let t = (try? String(contentsOf: Cerveau.dossier.appendingPathComponent("memoire.md"), encoding: .utf8)) ?? ""
        return ["t": "memoire", "texte": String(t.prefix(6000))]
    }
}
