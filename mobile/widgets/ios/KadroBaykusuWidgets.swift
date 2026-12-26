// Kadro Baykuşu — iOS Ana Ekran (Home Screen) & Kilit Ekranı (Lock Screen) WidgetKit Paketi
// Expo Prebuild / EAS Build sırasında iOS Widget Extension hedefi olarak eklenir.
// Paylaşılan App Group: "group.com.kadrobaykusu.app" -> "@kadrobaykusu/widget_snapshot_v1"

import WidgetKit
import SwiftUI

struct KadroWidgetSnapshot: Codable {
    let updatedAt: String
    let primaryScoreLabel: String
    let matchingCount: Int
    let microQuotaCount: Int
    let urgentInstitution: String
    let urgentTitle: String
    let urgentDaysLeft: Int
    let trackedHeadline: String
    let hasReserveAlert: Bool
}

struct KadroTimelineEntry: TimelineEntry {
    let date: Date
    let snapshot: KadroWidgetSnapshot
}

struct KadroTimelineProvider: TimelineProvider {
    private func loadSnapshot() -> KadroWidgetSnapshot {
        let defaults = UserDefaults(suiteName: "group.com.kadrobaykusu.app")
        if let raw = defaults?.string(forKey: "@kadrobaykusu/widget_snapshot_v1"),
           let data = raw.data(using: .utf8),
           let decoded = try? JSONDecoder().decode(KadroWidgetSnapshot.self, from: data) {
            return decoded
        }
        return KadroWidgetSnapshot(
            updatedAt: "12:30",
            primaryScoreLabel: "P3 84.6",
            matchingCount: 17,
            microQuotaCount: 5,
            urgentInstitution: "Sağlık Bakanlığı",
            urgentTitle: "VHKİ (4/A Kadrolu)",
            urgentDaysLeft: 2,
            trackedHeadline: "Tarım Bak. • Aşama 2/5",
            hasReserveAlert: false
        )
    }

    func placeholder(in context: Context) -> KadroTimelineEntry {
        KadroTimelineEntry(date: Date(), snapshot: loadSnapshot())
    }

    func getSnapshot(in context: Context, completion: @escaping (KadroTimelineEntry) -> Void) {
        completion(KadroTimelineEntry(date: Date(), snapshot: loadSnapshot()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<KadroTimelineEntry>) -> Void) {
        let entry = KadroTimelineEntry(date: Date(), snapshot: loadSnapshot())
        let nextRefresh = Calendar.current.date(byAdding: .minute, value: 30, to: Date())!
        completion(Timeline(entries: [entry], policy: .after(nextRefresh)))
    }
}

struct KadroWidgetView: View {
    @Environment(\.widgetFamily) var family
    var entry: KadroTimelineEntry

    var body: some View {
        switch family {
        case .accessoryCircular:
            // Kilit Ekranı Dairesel Geri Sayım Widget'ı
            VStack(spacing: 1) {
                Text("\(entry.snapshot.urgentDaysLeft)g")
                    .font(.headline.bold())
                Text("KPSS")
                    .font(.caption2)
            }
        case .accessoryInline:
            // Kilit Ekranı Saat Üstü Satır İçi Widget
            Text("🧭 \(entry.snapshot.urgentInstitution): Son \(entry.snapshot.urgentDaysLeft)g • \(entry.snapshot.matchingCount) İlan")
        case .accessoryRectangular:
            // Kilit Ekranı Dikdörtgen Widget
            VStack(alignment: .leading, spacing: 2) {
                Text("🦉 Kadro Baykuşu • \(entry.snapshot.matchingCount) Uygun")
                    .font(.caption.bold())
                Text("\(entry.snapshot.urgentInstitution) — Son \(entry.snapshot.urgentDaysLeft) gün")
                    .font(.caption2)
                    .lineLimit(1)
                Text(entry.snapshot.trackedHeadline)
                    .font(.caption2)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
        case .systemSmall:
            // Ana Ekran Küçük Widget
            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Text("🦉 Kadro Baykuşu")
                        .font(.caption.bold())
                        .foregroundColor(.teal)
                    Spacer()
                    Text(entry.snapshot.primaryScoreLabel)
                        .font(.caption2.bold())
                }
                Text("\(entry.snapshot.matchingCount)")
                    .font(.largeTitle.bold())
                Text("Tam Uygun İlan\n💎 \(entry.snapshot.microQuotaCount) Mikro Kontenjan")
                    .font(.caption2)
                    .foregroundColor(.secondary)
            }
            .padding()
        default:
            // Ana Ekran Orta (Medium) Radar Widget'ı
            HStack(spacing: 12) {
                VStack(alignment: .leading, spacing: 4) {
                    Text("🦉 Kadro Baykuşu Radarı")
                        .font(.caption.bold())
                        .foregroundColor(.teal)
                    Text("\(entry.snapshot.matchingCount) Uygun İlan")
                        .font(.title3.bold())
                    Text("💎 \(entry.snapshot.microQuotaCount) adet 1–5 kontenjan")
                        .font(.caption2)
                    Text(entry.snapshot.trackedHeadline)
                        .font(.caption2)
                        .foregroundColor(.secondary)
                }
                Spacer()
                VStack(alignment: .trailing, spacing: 4) {
                    Text("ACİL SON TARİH")
                        .font(.caption2.bold())
                        .foregroundColor(.red)
                    Text("Son \(entry.snapshot.urgentDaysLeft) gün")
                        .font(.headline.bold())
                    Text(entry.snapshot.urgentInstitution)
                        .font(.caption)
                        .lineLimit(1)
                    Text(entry.snapshot.urgentTitle)
                        .font(.caption2)
                        .foregroundColor(.secondary)
                        .lineLimit(1)
                }
            }
            .padding()
        }
    }
}

@main
struct KadroBaykusuWidgetBundle: WidgetBundle {
    var body: some Widget {
        KadroBaykusuMainWidget()
    }
}

struct KadroBaykusuMainWidget: Widget {
    let kind: String = "KadroBaykusuMainWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: KadroTimelineProvider()) { entry in
            KadroWidgetView(entry: entry)
        }
        .configurationDisplayName("Kadro Baykuşu KPSS Radarı")
        .description("Ana ekran ve kilit ekranından uygun KPSS ilanlarını, son tarih geri sayımını ve yedek çağrılarını takip et.")
        .supportedFamilies([
            .systemSmall,
            .systemMedium,
            .accessoryCircular,
            .accessoryRectangular,
            .accessoryInline
        ])
    }
}
