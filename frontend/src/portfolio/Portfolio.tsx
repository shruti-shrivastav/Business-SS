/**
 * The downloadable portfolio (SS-Contractors-Portfolio.pdf), drawn straight to
 * PDF with @react-pdf/renderer: no browser involved.
 *
 * Every word and photo comes from the data the website uses
 * (data/content.ts, data/projects.ts), so editing those and rebuilding is all
 * it takes. `pnpm build` writes the PDF into dist/; `pnpm portfolio` writes it
 * into public/ for the dev server. Only the switches below are specific to
 * the portfolio. Layout and colours are in this file; sizes are in mm.
 */
import { createContext, useContext, type ReactNode } from "react";
import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import {
  ABOUT,
  APPROACH_STEPS,
  ARCHITECT_POINTS,
  ARCHITECTS,
  CONTACT,
  FOUNDER_PROFILE,
  HERO,
  PROJECT_TYPES,
  REACH,
  SERVICES,
  TYPE_PROJECTS,
} from "../data/content";
import { coverOf, formatProjectArea, formatProjectCategory, getProject, type Project } from "../data/projects";
import { PORTFOLIO } from "./config";

/** Turns a site photo path ("/mid/x/01.webp") into something the PDF can embed. `w` x `h` (mm) is the box it fills. */
export type PhotoLoader = (src: string, w: number, h: number) => Promise<{ data: Buffer; format: "jpg" }>;
const PhotoContext = createContext<PhotoLoader>(() => Promise.reject(new Error("portfolio: no photo loader")));

/* ---------- look ---------- */
const C = {
  paper: "#f3f0e9", paper2: "#e8e3d8", ink: "#23281d", night: "#171a12",
  earth: "#9c4827", earthL: "#d0754b", muted: "#625f56", mutedD: "#aaa59a", soft: "#d2cdc1",
  line: "#d4d1c7", lineD: "#3b4034",
};
const M = "16mm"; // page margin
const W = 178; // content width, mm
const FONT = "DM Sans";
const A4 = { width: 595.28, height: 841.89 }; // pt

const s = StyleSheet.create({
  page: { fontFamily: FONT, fontSize: 10, lineHeight: 1.5, color: C.ink, backgroundColor: C.paper, padding: M, flexDirection: "column" },
  dark: { backgroundColor: C.night, color: C.paper },
  foot: { position: "absolute", left: M, right: M, bottom: "8mm", flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, letterSpacing: 1, textTransform: "uppercase", color: C.muted },
  eyebrowRow: { flexDirection: "row", alignItems: "center", marginBottom: "5mm" },
  eyebrow: { fontSize: 7.5, fontWeight: 600, letterSpacing: 1.1, textTransform: "uppercase", color: C.muted },
  rule: { width: "26mm", height: 0.8, marginLeft: "4mm", backgroundColor: C.line },
  h2: { fontWeight: 500, fontSize: 30, lineHeight: 1.04, letterSpacing: -0.9 },
  h2sm: { fontSize: 24, letterSpacing: -0.7 },
  lead: { fontSize: 11, lineHeight: 1.55, color: C.muted, marginTop: "5mm", maxWidth: "150mm" },
});

/* ---------- pieces ---------- */
/** DM Sans' main font file has no rupee sign; it lives in the Latin-extended one. */
function Rs({ children }: { children: string }) {
  return (
    <>
      {children.split(/(₹)/).map((t, i) =>
        t === "₹" ? (
          <Text key={i} style={{ fontFamily: `${FONT} Ext` }}>
            ₹
          </Text>
        ) : (
          t
        ),
      )}
    </>
  );
}

function Pic({ src, w, h, style }: { src: string; w: number; h: number; style?: object }) {
  const load = useContext(PhotoContext);
  return <Image src={load(src, w, h)} style={{ width: `${w}mm`, height: `${h}mm`, objectFit: "cover", ...style }} />;
}

function Sheet({ dark, no, children }: { dark?: boolean; no?: string; children: ReactNode }) {
  return (
    <Page size={A4} style={dark ? [s.page, s.dark] : s.page}>
      {children}
      {no && (
        <View style={s.foot}>
          <Text>SS Contractors</Text>
          <Text>{no}</Text>
        </View>
      )}
    </Page>
  );
}

function Eyebrow({ text, dark }: { text: string; dark?: boolean }) {
  return (
    <View style={s.eyebrowRow}>
      <Text style={[s.eyebrow, dark ? { color: C.mutedD } : {}]}>{text}</Text>
      <View style={[s.rule, dark ? { backgroundColor: C.lineD } : {}]} />
    </View>
  );
}

/** "25+ Years of Experience | Cities & States Served", as in the About section of the site */
function Facts({ dark }: { dark?: boolean }) {
  const line = dark ? C.lineD : C.line;
  const label = { fontSize: 7, fontWeight: 600, letterSpacing: 1.1, textTransform: "uppercase", color: dark ? C.mutedD : C.muted } as const;
  const accent = dark ? C.earthL : C.earth;
  return (
    <View style={{ flexDirection: "row", marginTop: "9mm", borderTopWidth: 0.8, borderBottomWidth: 0.8, borderColor: line }}>
      <View style={{ paddingVertical: "5mm" }}>
        <Text style={label}>{REACH.yearsLabel}</Text>
        <Text style={{ marginTop: "3mm", fontWeight: 500, fontSize: 40, lineHeight: 0.95, letterSpacing: -1.2, color: accent }}>{REACH.years}</Text>
      </View>
      <View style={{ marginLeft: "8mm", paddingLeft: "8mm", paddingVertical: "5mm", borderLeftWidth: 0.8, borderColor: line, flexGrow: 1 }}>
        <Text style={label}>{REACH.placesLabel}</Text>
        <View style={{ marginTop: "3mm", flexDirection: "row", flexWrap: "wrap", width: "74mm" }}>
          {REACH.places.map((p) => (
            <View key={p} style={{ width: "50%", flexDirection: "row", alignItems: "center", marginBottom: "1.2mm" }}>
              <View style={{ width: "1.5mm", height: "1.5mm", marginRight: "2.5mm", backgroundColor: accent }} />
              <Text style={{ fontWeight: 500, fontSize: 12 }}>{p}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/**
 * The same two facts stacked in a column, for the cover. It stretches to the
 * height of the title beside it: the label sits on the title's cap line, the
 * last city on the baseline of its last line.
 */
function FactsSide() {
  const label = { fontSize: 7, fontWeight: 600, letterSpacing: 1.1, textTransform: "uppercase", color: C.mutedD } as const;
  return (
    <View style={{ width: "58mm", paddingLeft: "8mm", paddingTop: "5.3mm", paddingBottom: "1mm", borderLeftWidth: 0.8, borderColor: C.lineD, justifyContent: "space-between" }}>
      <View>
        <Text style={label}>{REACH.yearsLabel}</Text>
        <Text style={{ marginTop: "2mm", fontWeight: 500, fontSize: 38, lineHeight: 0.95, letterSpacing: -1.3, color: C.earthL }}>{REACH.years}</Text>
      </View>
      <View style={{ paddingTop: "4mm", borderTopWidth: 0.8, borderColor: C.lineD }}>
        <Text style={label}>{REACH.placesLabel}</Text>
        <View style={{ marginTop: "3mm" }}>
          {REACH.places.map((p, i) => (
            <View key={p} style={{ flexDirection: "row", alignItems: "center", marginBottom: i === REACH.places.length - 1 ? 0 : "1.6mm" }}>
              <View style={{ width: "1.5mm", height: "1.5mm", marginRight: "2.5mm", backgroundColor: C.earthL }} />
              <Text style={{ fontWeight: 500, fontSize: 12, lineHeight: 1.1 }}>{p}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/* ---------- pages ---------- */
function Cover() {
  const photos = HERO.photos.slice(0, PORTFOLIO.coverPhotos).map((id) => `/mid/${id}.webp`);
  const cw = (W - 5) / 3;
  return (
    <Sheet dark>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Pic src="/images/logo.webp" w={12} h={12} style={{ borderRadius: 3 }} />
        <Text style={{ marginLeft: "4mm", fontWeight: 600, fontSize: 11 }}>SS Contractors</Text>
      </View>
      <View style={{ marginTop: "18mm", height: "69mm", flexDirection: "row", alignItems: "stretch", justifyContent: "space-between" }}>
        <View>
          {HERO.title.map((l, i) => (
            <Text key={l} style={{ fontWeight: 500, fontSize: 64, lineHeight: 0.98, letterSpacing: -2.2, color: i === HERO.title.length - 1 ? C.earthL : C.paper }}>
              {l}
            </Text>
          ))}
        </View>
        <FactsSide />
      </View>
      <Text style={{ marginTop: "8mm", maxWidth: "110mm", fontSize: 13, lineHeight: 1.5, color: C.soft }}>{HERO.sub}</Text>
      <View style={{ marginTop: "12mm" }}>
        {[photos.slice(0, 3), photos.slice(3, 6)].map((row, r) => (
          <View key={r} style={{ flexDirection: "row", marginTop: r ? "2.5mm" : 0 }}>
            {row.map((p, i) => (
              <Pic key={p + i} src={p} w={cw} h={64} style={{ marginLeft: i ? "2.5mm" : 0 }} />
            ))}
          </View>
        ))}
      </View>
    </Sheet>
  );
}

function About({ no }: { no: string }) {
  const tw = (W - 8) / 3;
  return (
    <Sheet no={no}>
      <Eyebrow text="01 — About" />
      <Text style={[s.h2, { maxWidth: "150mm" }]}>{ABOUT.title}</Text>
      <Text style={s.lead}>{ABOUT.text}</Text>
      <Facts />
      <View style={{ flexDirection: "row", alignItems: "center", marginTop: "10mm", padding: "6mm", backgroundColor: C.paper2, borderWidth: 0.8, borderColor: C.line }}>
        <Pic src={FOUNDER_PROFILE.image} w={54} h={46} style={{ objectPositionY: "0%" }} />
        <View style={{ flex: 1, marginLeft: "8mm" }}>
          <Text style={{ fontSize: 9.5, lineHeight: 1.6, color: C.muted }}>“{FOUNDER_PROFILE.quote}”</Text>
          <Text style={{ marginTop: "4mm", fontWeight: 600, fontSize: 10.5 }}>{FOUNDER_PROFILE.name}</Text>
          <Text style={{ fontSize: 7, fontWeight: 600, letterSpacing: 1, textTransform: "uppercase", color: C.earth }}>{FOUNDER_PROFILE.role}</Text>
        </View>
      </View>
      <View style={{ marginTop: "10mm" }}>
        <Eyebrow text="What We Build" />
        <View style={{ flexDirection: "row" }}>
          {PROJECT_TYPES.map((t, i) => (
            <View key={t} style={{ marginLeft: i ? "4mm" : 0 }}>
              <Pic src={coverOf(getProject(TYPE_PROJECTS[t])!).mid} w={tw} h={64} />
              <Text style={{ marginTop: "2.5mm", fontWeight: 500, fontSize: 13 }}>{t}</Text>
            </View>
          ))}
        </View>
      </View>
    </Sheet>
  );
}

function Services({ no }: { no: string }) {
  return (
    <Sheet no={no}>
      <Eyebrow text="02 — What We Do" />
      <Text style={s.h2}>Our Services</Text>
      <View style={{ marginTop: "9mm", flexDirection: "row", flexWrap: "wrap" }}>
        {SERVICES.map((v, i) => (
          <View key={v.id} style={{ width: "50%", height: "49mm", marginBottom: "7mm", flexDirection: "row", paddingRight: i % 2 ? 0 : "4mm", paddingLeft: i % 2 ? "4mm" : 0 }}>
            <Pic src={`/mid/${v.photos[0]}.webp`} w={40} h={49} />
            <View style={{ flex: 1, marginLeft: "5mm" }}>
              <Text style={{ fontSize: 8, fontWeight: 600, letterSpacing: 0.8, color: C.earth }}>{String(i + 1).padStart(2, "0")}</Text>
              <Text style={{ marginTop: "1mm", fontWeight: 500, fontSize: 14, lineHeight: 1.15, letterSpacing: -0.2 }}>{v.name}</Text>
              <Text style={{ marginTop: "2.5mm", fontSize: 8.8, lineHeight: 1.5, color: C.muted }}>{v.desc}</Text>
            </View>
          </View>
        ))}
      </View>
    </Sheet>
  );
}

function Working({ no }: { no: string }) {
  const photo = getProject("vasant-vihar")?.images[11];
  return (
    <Sheet no={no}>
      <View style={{ flexDirection: "row" }}>
        <View style={{ flex: 1, paddingRight: "10mm" }}>
          <Eyebrow text="03 — For Architects" />
          <Text style={s.h2}>{ARCHITECTS.title[0]}</Text>
          <Text style={[s.h2, { color: C.earth }]}>{ARCHITECTS.title[1]}</Text>
          <Text style={s.lead}>{ARCHITECTS.text}</Text>
          <View style={{ marginTop: "7mm" }}>
            {ARCHITECT_POINTS.map((p, i) => (
              <View key={p} style={{ flexDirection: "row", alignItems: "center", paddingVertical: "2.4mm", borderTopWidth: 0.8, borderBottomWidth: i === ARCHITECT_POINTS.length - 1 ? 0.8 : 0, borderColor: C.line }}>
                <View style={{ width: "1.6mm", height: "1.6mm", marginRight: "3mm", backgroundColor: C.earth }} />
                <Text style={{ fontWeight: 500, fontSize: 10.5 }}>{p}</Text>
              </View>
            ))}
          </View>
        </View>
        {photo && <Pic src={photo.mid} w={70} h={108} />}
      </View>
      <View style={{ marginTop: "14mm" }}>
        <Eyebrow text="04 — Our Approach" />
        <Text style={[s.h2, s.h2sm]}>How We Work</Text>
      </View>
      <View style={{ marginTop: "7mm", borderTopWidth: 0.8, borderColor: C.line }}>
        {APPROACH_STEPS.map((a) => (
          <View key={a.num} style={{ flexDirection: "row", alignItems: "center", height: "17.5mm", borderBottomWidth: 0.8, borderColor: C.line }}>
            <Text style={{ width: "16mm", fontSize: 8.5, fontWeight: 600, letterSpacing: 0.8, color: C.earth }}>{a.num}</Text>
            <Text style={{ width: "38mm", fontWeight: 500, fontSize: 15, letterSpacing: -0.2 }}>{a.title}</Text>
            <Text style={{ flex: 1, fontSize: 10, color: C.muted }}>{a.desc}</Text>
          </View>
        ))}
      </View>
    </Sheet>
  );
}

/** Column count for n photographs: whole rows only, as many photos as possible, the area well filled */
function pickGrid(n: number) {
  const { cols, gap, height, aspect } = PORTFOLIO.grid;
  let best = { cols: 1, rows: 0, w: W, h: 0 };
  let bestScore = -1;
  for (const c of cols) {
    const w = (W - gap * (c - 1)) / c;
    const h0 = w * aspect;
    const rows = Math.min(Math.floor(n / c), Math.floor((height + gap) / (h0 + gap)));
    if (rows < 1) continue;
    const h = Math.round(Math.min(w, (height - (rows - 1) * gap) / rows) * 10) / 10;
    const used = rows * h + (rows - 1) * gap;
    const score = rows * c + (8 * used) / height;
    if (score > bestScore) [best, bestScore] = [{ cols: c, rows, w, h }, score];
  }
  return best;
}

/** One project: its cover, facts, and as many of its other photographs as the page holds */
function ProjectPage({ p, n, total, no }: { p: Project; n: number; total: number; no: string }) {
  const cover = coverOf(p);
  const rest = p.images.filter((i) => i !== cover);
  const facts = (
    [
      ["Client", p.clientName],
      ["Architect", p.architect],
      ["Site", p.siteAddress],
      ["Area", formatProjectArea(p)],
      ["Estimated Cost", p.costing],
      ["Time of Completion", p.completionTime],
    ] as [string, string | null][]
  ).filter((f): f is [string, string] => !!f[1]);
  const { gap } = PORTFOLIO.grid;
  const dense = rest.length >= PORTFOLIO.grid.minPhotos; // enough photos for a grid: cover and facts side by side
  const grid = pickGrid(rest.length);
  const shown = rest.slice(0, grid.cols * grid.rows);
  const factLabel = { fontSize: 7, fontWeight: 600, letterSpacing: 0.9, textTransform: "uppercase", color: C.muted } as const;

  const head = (
    <>
      <Eyebrow text={`${String(n).padStart(2, "0")} / ${String(total).padStart(2, "0")} — ${formatProjectCategory(p)}`} />
      <Text style={[s.h2, s.h2sm]}>{p.title}</Text>
    </>
  );

  if (!dense) {
    // one or two photographs: a big cover, then the facts in two columns
    const pairs = Array.from({ length: Math.ceil(facts.length / 2) }, (_, i) => facts.slice(i * 2, i * 2 + 2));
    const sw = (W - gap * (shown.length - 1)) / Math.max(shown.length, 1);
    return (
      <Sheet no={no}>
        {head}
        <Pic src={cover.large} w={W} h={shown.length ? 136 : 168} style={{ marginTop: "6mm" }} />
        {shown.length > 0 && (
          <View style={{ flexDirection: "row", marginTop: `${gap}mm` }}>
            {shown.map((i, k) => (
              <Pic key={i.src} src={i.mid} w={sw} h={32} style={{ marginLeft: k ? `${gap}mm` : 0 }} />
            ))}
          </View>
        )}
        {p.description && <Text style={{ marginTop: "7mm", fontSize: 10.5, lineHeight: 1.55 }}>{p.description}</Text>}
        <View style={{ marginTop: "5mm", borderTopWidth: 0.8, borderColor: C.line }}>
          {pairs.map((row, r) => (
            <View key={r} style={{ flexDirection: "row", borderBottomWidth: 0.8, borderColor: C.line }}>
              {row.map(([k, v], i) => (
                <View key={k} style={{ flex: 1, flexDirection: "row", paddingVertical: "2.4mm", marginLeft: i ? "8mm" : 0 }}>
                  <Text style={[factLabel, { width: "34mm", paddingTop: 1 }]}>{k}</Text>
                  <Text style={{ flex: 1, fontSize: 9, fontWeight: 500 }}>
                    <Rs>{v}</Rs>
                  </Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      </Sheet>
    );
  }

  // many photographs: cover (left) and description + facts (right), then the grid
  const coverW = 112;
  const lines = Array.from({ length: grid.rows }, (_, r) => shown.slice(r * grid.cols, (r + 1) * grid.cols));
  return (
    <Sheet no={no}>
      {head}
      <View style={{ flexDirection: "row", marginTop: "6mm", height: "92mm" }}>
        <Pic src={cover.mid} w={coverW} h={92} />
        <View style={{ flex: 1, marginLeft: "7mm" }}>
          {p.description && <Text style={{ fontSize: 9.2, lineHeight: 1.5, color: C.muted, marginBottom: "3mm" }}>{p.description}</Text>}
          {facts.map(([k, v], i) => (
            <View key={k} style={{ paddingVertical: "1.7mm", borderTopWidth: 0.8, borderBottomWidth: i === facts.length - 1 ? 0.8 : 0, borderColor: C.line }}>
              <Text style={factLabel}>{k}</Text>
              <Text style={{ marginTop: "0.6mm", fontSize: 8.8, lineHeight: 1.35, fontWeight: 500 }}>
                <Rs>{v}</Rs>
              </Text>
            </View>
          ))}
        </View>
      </View>
      <View style={{ marginTop: `${gap + 2}mm` }}>
        {lines.map((row, r) => (
          <View key={r} style={{ flexDirection: "row", marginTop: r ? `${gap}mm` : 0 }}>
            {row.map((i, k) => (
              <Pic key={i.src} src={i.mid} w={grid.w} h={grid.h} style={{ marginLeft: k ? `${gap}mm` : 0 }} />
            ))}
          </View>
        ))}
      </View>
    </Sheet>
  );
}

function Closing() {
  const tw = (W - 5) / 3;
  return (
    <Sheet dark>
      <View style={{ flexGrow: 1, justifyContent: "center" }}>
        <Pic src="/images/logo.webp" w={18} h={18} style={{ borderRadius: 4, marginBottom: "14mm" }} />
        <Text style={[s.h2, { fontSize: 44, letterSpacing: -1.5 }]}>{CONTACT.title}</Text>
        <Text style={[s.lead, { color: C.mutedD }]}>{CONTACT.text}</Text>
        <Text style={{ marginTop: "8mm", fontSize: 16, fontWeight: 500, color: C.earthL }}>{CONTACT.email}</Text>
        <Facts dark />
        <View style={{ flexDirection: "row", marginTop: "16mm" }}>
          {PORTFOLIO.projects().slice(0, 3).map((p, i) => (
            <Pic key={p.id} src={coverOf(p).mid} w={tw} h={58} style={{ marginLeft: i ? "2.5mm" : 0 }} />
          ))}
        </View>
      </View>
    </Sheet>
  );
}

export default function Portfolio({ photo }: { photo: PhotoLoader }) {
  const projects = PORTFOLIO.projects();
  let page = 1;
  const next = () => String(++page).padStart(2, "0");
  return (
    <PhotoContext.Provider value={photo}>
    <Document title="SS Contractors — Portfolio" author="SS Contractors" subject={HERO.sub}>
      <Cover />
      <About no={next()} />
      <Services no={next()} />
      <Working no={next()} />
      {projects.map((p, i) => (
        <ProjectPage key={p.id} p={p} n={i + 1} total={projects.length} no={next()} />
      ))}
      <Closing />
    </Document>
    </PhotoContext.Provider>
  );
}
