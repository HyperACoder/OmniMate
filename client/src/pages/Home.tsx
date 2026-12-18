import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Activity,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clipboard,
  Clock3,
  FileImage,
  FileText,
  Flower2,
  Heart,
  Home as HomeIcon,
  Library,
  LoaderCircle,
  MessageCircle,
  Mic,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Trash2,
  Upload,
  X,
  BookOpen,
  ListChecks,
  Download,
  type LucideIcon,
} from "lucide-react";
import {
  all,
  clearAll,
  getSetting,
  put,
  remove,
  setSetting,
  type CareItem,
  type Category,
  type ChatMessage,
  type JournalEntry,
  type StoredDocument,
} from "@/lib/localStore";
import { extractPdf } from "@/lib/pdfReader";
import { scanFieldEvidence } from "@/features/scan/fieldEvidence";
import { toast } from "sonner";

type Tab = "Today" | "Records" | "Scan" | "Companion" | "Timeline" | "Journal";
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
const tabs: { name: Tab; icon: LucideIcon }[] = [
  { name: "Today", icon: HomeIcon },
  { name: "Records", icon: Library },
  { name: "Scan", icon: FileText },
  { name: "Companion", icon: MessageCircle },
  { name: "Timeline", icon: Activity },
  { name: "Journal", icon: BookOpen },
];
const moods = [
  { name: "Low", face: "☁️" },
  { name: "Flat", face: "😶" },
  { name: "Okay", face: "🙂" },
  { name: "Good", face: "😊" },
  { name: "Bright", face: "☀️" },
];
const cats: Category[] = [
  "Pathology",
  "Blood tests",
  "Imaging",
  "Treatment records",
  "Discharge summaries",
  "Other",
];
const id = () => crypto.randomUUID();
const dateLabel = (s: string) => {
  if (!s) return "Date not set";
  return new Date(`${s}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};
function AmbientCanvas({ enabled }: { enabled: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;
    let raf = 0,
      w = 0,
      h = 0,
      dpr = 1,
      last = 0,
      px = 0.5,
      py = 0.5;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const pointer = (e: PointerEvent) => {
      px = e.clientX / Math.max(1, w);
      py = e.clientY / Math.max(1, h);
    };
    const paint = (now: number) => {
      if (enabled && now - last < 1000 / 30) {
        raf = requestAnimationFrame(paint);
        return;
      }
      last = now;
      const t = now / 1000;
      ctx.clearRect(0, 0, w, h);
      const reach = Math.max(w, h);
      const blobs = [
        {
          x: 0.13 + Math.sin(t * 0.58) * 0.27,
          y: 0.18 + Math.cos(t * 0.47) * 0.19,
          r: reach * 0.53,
          c: "rgba(222,151,126,.74)",
        },
        {
          x: 0.88 + Math.cos(t * 0.51) * 0.25,
          y: 0.36 + Math.sin(t * 0.57) * 0.2,
          r: reach * 0.54,
          c: "rgba(143,183,132,.68)",
        },
        {
          x: 0.47 + Math.sin(t * 0.43) * 0.26,
          y: 0.91 + Math.cos(t * 0.39) * 0.16,
          r: reach * 0.49,
          c: "rgba(174,151,202,.60)",
        },
        {
          x: 0.61 + Math.cos(t * 0.37) * 0.3,
          y: 0.7 + Math.sin(t * 0.49) * 0.22,
          r: reach * 0.36,
          c: "rgba(223,188,137,.46)",
        },
      ];
      for (const b of blobs) {
        const x = b.x * w + (px - 0.5) * 72,
          y = b.y * h + (py - 0.5) * 54,
          g = ctx.createRadialGradient(x, y, 0, x, y, b.r);
        g.addColorStop(0, b.c);
        g.addColorStop(0.46, b.c.replace(/\.\d+\)/, ".29)"));
        g.addColorStop(1, "rgba(247,244,236,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      if (enabled) raf = requestAnimationFrame(paint);
    };
    const onResize = () => {
      resize();
      if (!enabled) paint(0);
    };
    resize();
    if (enabled) raf = requestAnimationFrame(paint);
    else paint(0);
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", pointer, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", pointer);
    };
  }, [enabled]);
  return (
    <canvas ref={ref} className="react-ambient-canvas" aria-hidden="true" />
  );
}

function Glass({
  children,
  className = "",
  ...props
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <section className={`glass ${className}`} onClick={props.onClick}>
      {children}
    </section>
  );
}
function Label({ children }: { children: ReactNode }) {
  return <div className="eyebrow">{children}</div>;
}
function Button({
  children,
  onClick,
  kind = "plain",
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  kind?: "plain" | "solid" | "outline" | "quiet";
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      className={`btn ${kind}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
function Empty({
  icon: Icon = FileText,
  title,
  detail,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  detail: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon size={19} />
      </span>
      <strong>{title}</strong>
      <p>{detail}</p>
      {action}
    </div>
  );
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export default function Home() {
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [grammarBusy, setGrammarBusy] = useState(false);
  const [replyStreaming, setReplyStreaming] = useState(false);
  useEffect(() => {
    const check = () =>
      setStandalone(
        window.matchMedia("(display-mode: standalone)").matches ||
          Boolean(
            (navigator as Navigator & { standalone?: boolean }).standalone
          )
      );
    check();
    const prompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const installed = () => {
      setInstallPrompt(null);
      check();
      toast.success("OmniMate is ready on your device.");
    };
    window.addEventListener("beforeinstallprompt", prompt);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.removeEventListener("beforeinstallprompt", prompt);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);
  const [tab, setTab] = useState<Tab>("Today"),
    [docs, setDocs] = useState<StoredDocument[]>([]),
    [items, setItems] = useState<CareItem[]>([]),
    [entries, setEntries] = useState<JournalEntry[]>([]),
    [messages, setMessages] = useState<ChatMessage[]>([]),
    [loading, setLoading] = useState(true),
    [mood, setMood] = useState(""),
    [note, setNote] = useState(""),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All"),
    [modal, setModal] = useState<
      "event" | "journal" | "settings" | "account" | null
    >(null),
    [editId, setEditId] = useState(""),
    [selectedDoc, setSelectedDoc] = useState<StoredDocument | null>(null),
    [busy, setBusy] = useState(false),
    [provider, setProvider] = useState({
      url: "http://localhost:11434/v1",
      model: "",
    }),
    [input, setInput] = useState(""),
    [expanded, setExpanded] = useState<string[]>([]),
    [form, setForm] = useState({
      title: "",
      type: "Appointment",
      date: "",
      time: "",
      location: "",
      dose: "",
      schedule: "",
      notes: "",
    });
  const fileRef = useRef<HTMLInputElement>(null);
  const chatEnd = useRef<HTMLDivElement>(null);
  const refresh = async () => {
    const [d, i, j, m, p, motion] = await Promise.all([
      all<StoredDocument>("documents"),
      all<CareItem>("timeline"),
      all<JournalEntry>("journal"),
      all<ChatMessage>("messages"),
      getSetting<typeof provider>("provider"),
      getSetting<boolean>("motion-enabled"),
    ]);
    setDocs(d.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)));
    setItems(i.sort((a, b) => a.date.localeCompare(b.date)));
    setEntries(j.sort((a, b) => b.date.localeCompare(a.date)));
    setMessages(m.sort((a, b) => a.at.localeCompare(b.at)));
    if (p) setProvider(p);
    if (motion !== undefined) setMotionEnabled(motion);
    setLoading(false);
  };
  useEffect(() => {
    refresh().catch(() => {
      setLoading(false);
      toast.error("Local storage is unavailable in this browser.");
    });
  }, []);
  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, tab]);
  const upcoming = items
    .filter(x => x.date >= new Date().toISOString().slice(0, 10))
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const filteredDocs = useMemo(
    () =>
      docs.filter(
        d =>
          (filter === "All" || d.category === filter) &&
          d.name.toLowerCase().includes(query.toLowerCase())
      ),
    [docs, filter, query]
  );
  const saveMood = async () => {
    if (!mood) {
      toast.error("Choose a mood first.");
      return;
    }
    await put("journal", {
      id: id(),
      date: new Date().toISOString(),
      mood,
      symptoms: "",
      note,
      sleep: "",
      energy: "",
    });
    setNote("");
    setMood("");
    await refresh();
    toast.success("Check-in saved to your private journal.");
  };
  const openEvent = (item?: CareItem) => {
    setEditId(item?.id || "");
    setForm({
      title: item?.title || "",
      type: item?.type || "Appointment",
      date: item?.date || new Date().toISOString().slice(0, 10),
      time: item?.time || "",
      location: item?.location || "",
      dose: item?.dose || "",
      schedule: item?.schedule || "",
      notes: item?.notes || "",
    });
    setModal("event");
  };
  const submitEvent = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error("Add a title to continue.");
      return;
    }
    const rec: CareItem = {
      id: editId || id(),
      title: form.title,
      type: form.type,
      date: form.date,
      time: form.time,
      location: form.location,
      dose: form.dose,
      schedule: form.schedule,
      notes: form.notes,
    };
    await put("timeline", rec);
    setModal(null);
    await refresh();
    toast.success(editId ? "Entry updated." : "Entry added to your timeline.");
  };
  const saveJournal = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() && !form.notes.trim()) {
      toast.error("Add a note or a title.");
      return;
    }
    await put("journal", {
      id: id(),
      date: new Date().toISOString(),
      mood: mood || "Okay",
      symptoms: form.title,
      note: form.notes,
      sleep: form.schedule,
      energy: form.dose,
    });
    setForm({
      title: "",
      type: "Appointment",
      date: "",
      time: "",
      location: "",
      dose: "",
      schedule: "",
      notes: "",
    });
    setMood("");
    setModal(null);
    await refresh();
    toast.success("Journal entry saved.");
  };
  const processFiles = async (files: FileList | null) => {
    if (!files) return;
    setBusy(true);
    let completed = 0;
    for (const f of Array.from(files)) {
      if (!/^(application\/pdf|image\/(jpeg|png))$/.test(f.type)) {
        toast.error(`${f.name}: choose a PDF, JPG or PNG.`);
        continue;
      }
      const d: StoredDocument = {
        id: id(),
        name: f.name,
        category: f.name.toLowerCase().includes("path") ? "Pathology" : "Other",
        uploadedAt: new Date().toISOString(),
        status: "Reading document",
        mime: f.type,
        size: f.size,
        file: f,
      };
      try {
        if (f.type === "application/pdf") {
          const result = await extractPdf(f);
          d.pages = result.pages;
          d.status = result.pages.some(p => p.text)
            ? "Text extracted · needs review"
            : "No selectable text · OCR needed";
        } else d.status = "Image stored · OCR needed";
        await put("documents", d);
        completed++;
      } catch (err) {
        d.status = "Could not read file";
        await put("documents", d);
        console.error(err);
        toast.error(
          `Could not extract text from ${f.name}. The original is saved.`
        );
      }
    }
    await refresh();
    setBusy(false);
    if (completed)
      toast.success(
        `${completed} document${completed === 1 ? "" : "s"} added. Review the source text before relying on it.`
      );
    setTab("Scan");
  };
  const uploadArea = (
    <div
      className="dropzone"
      onDragOver={e => e.preventDefault()}
      onDrop={e => {
        e.preventDefault();
        void processFiles(e.dataTransfer.files);
      }}
    >
      <span className="drop-icon">
        <Upload size={22} />
      </span>
      <strong>Bring your report into focus</strong>
      <p>Drop a report here, or choose a file from your device.</p>
      <Button kind="outline" onClick={() => fileRef.current?.click()}>
        <Upload size={15} /> Choose files
      </Button>
      <small>PDF, JPG or PNG · stays in this browser</small>
      <input
        ref={fileRef}
        type="file"
        hidden
        multiple
        accept="application/pdf,image/jpeg,image/png"
        onChange={e => void processFiles(e.target.files)}
      />
    </div>
  );
  const removeDoc = async (d: StoredDocument) => {
    await remove("documents", d.id);
    if (selectedDoc?.id === d.id) setSelectedDoc(null);
    await refresh();
    toast.success("Document removed from this browser.");
  };
  const askCompanion = async (e: FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    const user: ChatMessage = {
      id: id(),
      role: "user",
      text,
      at: new Date().toISOString(),
    };
    const next = [...messages, user];
    setInput("");
    setMessages(next);
    await put("messages", user);
    setBusy(true);
    try {
      if (!provider.model.trim())
        throw new Error(
          "Add an AI model in settings to connect your local provider."
        );
      const base = provider.url.replace(/\/$/, "");
      const resp = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: provider.model,
          max_tokens: 160,
          stream: true,
          messages: [
            {
              role: "system",
              content:
                "You are a warm and grounded cancer-care companion. Be concise and empathetic; ask whether the person wants listening or practical help. Do not diagnose, recommend treatment or medication, make survival predictions, claim to have feelings, or replace human care. If the user indicates imminent danger or self-harm, encourage immediate contact with local emergency services and a trusted person.",
            },
            ...next
              .slice(-10)
              .map(m => ({ role: m.role, content: m.text })),
          ],
        }),
      });
      if (!resp.ok)
        throw new Error(
          `Provider responded ${resp.status}. Check that it is running and allows browser requests.`
        );
      const reader = resp.body?.getReader();
      if (!reader) throw new Error("The provider returned no response stream.");
      const decoder = new TextDecoder();
      const reply: ChatMessage = {
        id: id(),
        role: "assistant",
        text: "",
        at: new Date().toISOString(),
      };
      let answer = "";
      let buffer = "";
      const addLine = (line: string) => {
        if (!line.startsWith("data:")) return;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") return;
        let chunk: {
          choices?: { delta?: { content?: string } }[];
        };
        try {
          chunk = JSON.parse(payload);
        } catch {
          throw new Error("The provider returned an invalid streaming response.");
        }
        const delta = chunk.choices?.[0]?.delta?.content;
        if (!delta) return;
        answer += delta;
        setReplyStreaming(true);
        setMessages(current => {
          const existing = current.some(m => m.id === reply.id);
          return existing
            ? current.map(m =>
                m.id === reply.id ? { ...reply, text: answer } : m
              )
            : [...current, { ...reply, text: answer }];
        });
      };
      try {
        while (true) {
          const { value, done } = await reader.read();
          buffer += decoder.decode(value, { stream: !done });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() || "";
          for (const line of lines) addLine(line);
          if (done) break;
        }
        if (buffer) addLine(buffer);
      } finally {
        reader.releaseLock();
      }
      if (!answer.trim())
        throw new Error("The provider returned no reply.");
      reply.text = answer;
      await put("messages", reply);
      await refresh();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "The AI provider could not be reached.";
      toast.error(msg);
      const failed: ChatMessage = {
        id: id(),
        role: "assistant",
        text: `I couldn't reach your configured AI provider. ${msg} Your message is still saved here; you can retry when the provider is available.`,
        at: new Date().toISOString(),
      };
      await put("messages", failed);
      await refresh();
    } finally {
      setReplyStreaming(false);
      setBusy(false);
    }
  };
  const exportReview = (doc: StoredDocument) => {
    const win = window.open("", "_blank", "noopener,noreferrer");
    if (!win) {
      toast.error("Allow pop-ups to print or save this review.");
      return;
    }
    const esc = (s: string) =>
      s.replace(
        /[&<>"']/g,
        c =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[c] || c
      );
    const pages = doc.pages || [];
    win.document.write(
      `<!doctype html><html><head><title>${esc(doc.name)} · OmniMate source review</title><meta charset="utf-8"><style>body{font:14px/1.6 Arial,sans-serif;color:#3f493e;max-width:780px;margin:42px auto;padding:0 24px}h1,h2{font-family:Georgia,serif;font-weight:400}h1{font-size:28px}small{color:#777}.notice{padding:13px;background:#edf1e8;border-radius:8px;margin:22px 0}.page{border-top:1px solid #ddd;padding:16px 0}.page h2{font-size:15px;color:#71806a}.page p{font-family:Georgia,serif;white-space:pre-wrap}@media print{body{margin:0;max-width:none}}</style></head><body><small>OMNIMATE · CARE, CONNECTED</small><h1>${esc(doc.name)}</h1><small>${esc(doc.category)} · Added ${esc(dateLabel(doc.uploadedAt.slice(0, 10)))}</small><div class="notice">Source text only. This is not an AI interpretation or medical advice. Keyword matching can miss context; verify findings against the original report and discuss with your care team. “Not reported” does not mean a negative result.</div>${pages.map(p => `<section class="page"><h2>Page ${p.page}</h2><p>${esc(p.text || "No selectable text extracted from this page.")}</p></section>`).join("")}<script>window.addEventListener('load',()=>window.print())<\/script></body></html>`
    );
    win.document.close();
  };
  const openSettings = () => setModal("settings");
  const setMotion = async (value: boolean) => {
    setMotionEnabled(value);
    await setSetting("motion-enabled", value);
    toast.success(
      value ? "Ambient motion is on." : "Ambient motion is paused."
    );
  };
  const improveGrammar = async (
    text: string,
    apply: (value: string) => void
  ) => {
    if (!text.trim()) {
      toast.info("Write a note first, then you can improve its grammar.");
      return;
    }
    if (!provider.model.trim()) {
      toast.info(
        "Connect an AI provider in Settings to improve grammar. Browser spell-check is also available."
      );
      return;
    }
    setGrammarBusy(true);
    try {
      const base = provider.url.replace(/\/$/, "");
      const resp = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: provider.model,
          temperature: 0.1,
          messages: [
            {
              role: "system",
              content:
                "You are a careful copy editor. Correct spelling, grammar, and punctuation only. Preserve the writer's meaning and every name, date, number, medication dose, clinical term, negation, and uncertainty exactly. Do not add, remove, or interpret medical information. Return only the corrected text, with paragraph breaks preserved; no preface or commentary.",
            },
            { role: "user", content: text },
          ],
        }),
      });
      if (!resp.ok)
        throw new Error(
          `Provider responded ${resp.status}. Check that it is running and allows browser requests.`
        );
      const data = await resp.json();
      const corrected = data.choices?.[0]?.message?.content;
      if (typeof corrected !== "string" || !corrected.trim())
        throw new Error("The provider returned no corrected text.");
      apply(corrected.trim());
      toast.success("Grammar improved. Review the edits before saving.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not improve grammar. Your note is unchanged."
      );
    } finally {
      setGrammarBusy(false);
    }
  };
  const installApp = async () => {
    if (standalone) {
      toast.info("OmniMate is already installed on this device.");
      return;
    }
    if (installPrompt) {
      await installPrompt.prompt();
      const result = await installPrompt.userChoice;
      if (result.outcome === "accepted") setInstallPrompt(null);
      return;
    }
    const isIOS =
      /iPad|iPhone|iPod/.test(navigator.userAgent) &&
      !(window as Window & { MSStream?: unknown }).MSStream;
    if (isIOS) {
      toast.info(
        "To install OmniMate: tap Share in Safari, then choose Add to Home Screen.",
        { duration: 6500 }
      );
      return;
    }
    toast.info(
      "Use your browser’s Install app option to add OmniMate to your desktop or home screen.",
      { duration: 6500 }
    );
  };
  const downloadDoc = (doc: StoredDocument) => {
    if (!doc.file) {
      toast.error("Original file is not available.");
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(doc.file);
    a.download = doc.name;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const addToggle = (key: string) =>
    setExpanded(v =>
      v.includes(key) ? v.filter(x => x !== key) : [...v, key]
    );
  const pageTitles: Record<Tab, { title: string; sub: string }> = {
    Today: {
      title: "A little more connected.",
      sub: "Your care, held in one calm place.",
    },
    Records: {
      title: "Your records, in one place.",
      sub: "Personal health information, organised the way you need it.",
    },
    Scan: {
      title: "A clearer read, together.",
      sub: "Review the words in your report, with their page references.",
    },
    Companion: {
      title: "You can take your time.",
      sub: "A quiet place to put what’s on your mind.",
    },
    Timeline: {
      title: "Your care, in your own words.",
      sub: "A timeline shaped by the details you choose to add.",
    },
    Journal: {
      title: "Make room for how you feel.",
      sub: "A private space for check-ins and reflections.",
    },
  };
  const title = pageTitles[tab];
  const docRows = (data: StoredDocument[]) =>
    data.map(d => (
      <div className="document-row" key={d.id}>
        <span className="file-icon">
          <FileText size={17} />
        </span>
        <button
          className="doc-name"
          onClick={() => {
            setSelectedDoc(d);
            setTab("Scan");
          }}
        >
          <strong>{d.name}</strong>
          <small>
            {d.category} · {dateLabel(d.uploadedAt.slice(0, 10))}
          </small>
        </button>
        <select
          className="category-select"
          aria-label={`Category for ${d.name}`}
          value={d.category}
          onChange={async e => {
            await put("documents", {
              ...d,
              category: e.target.value as Category,
            });
            await refresh();
          }}
        >
          {cats.map(c => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <span className="status-chip">{d.status}</span>
        <button
          className="icon-button"
          title="Open original"
          onClick={() => downloadDoc(d)}
        >
          <ArrowDownToLine size={16} />
        </button>
        <button
          className="icon-button danger"
          title="Delete document"
          onClick={() => void removeDoc(d)}
        >
          <Trash2 size={15} />
        </button>
      </div>
    ));
  const timelineRows = (data: CareItem[]) =>
    data.map(it => (
      <article className="event-row" key={it.id}>
        <div className="event-dot" />
        <div className="event-main">
          <div className="event-meta">
            {dateLabel(it.date)}
            {it.time ? ` · ${it.time}` : ""} <span>· {it.type}</span>
          </div>
          <strong>{it.title}</strong>
          {it.location && <small>{it.location}</small>}
          {it.dose && (
            <small>
              {it.dose}
              {it.schedule ? ` · ${it.schedule}` : ""}
            </small>
          )}
          {it.notes && <p>{it.notes}</p>}
        </div>
        <button
          className="icon-button"
          title="Edit"
          onClick={() => openEvent(it)}
        >
          <MoreHorizontal size={18} />
        </button>
        <button
          className="icon-button danger"
          title="Delete"
          onClick={() =>
            void remove("timeline", it.id)
              .then(refresh)
              .then(() => toast.success("Timeline entry deleted."))
          }
        >
          <Trash2 size={15} />
        </button>
      </article>
    ));
  if (loading)
    return (
      <div className="loading-screen">
        <div className="brand-mark">om</div>
        <LoaderCircle className="spin" size={22} />
        <span>Opening your space…</span>
      </div>
    );
  return (
    <div className="app-shell" data-motion={motionEnabled ? "on" : "off"}>
      <AmbientCanvas enabled={motionEnabled} />
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="ambient ambient-three" />
      <header className="topbar">
        <button
          className="wordmark"
          onClick={() => setTab("Today")}
          aria-label="OmniMate home"
        >
          <span className="brand-mark">om</span>
          <span>
            <strong>
              omni<span>mate</span>
            </strong>
            <small>CARE, CONNECTED</small>
          </span>
        </button>
        <div className="topbar-right">
          <span className="local-badge">
            <span />
            Saved on this device
          </span>
          <button
            className="install-button"
            onClick={() => void installApp()}
            title={standalone ? "App installed" : "Install OmniMate"}
          >
            <Download size={15} />
            <span>{standalone ? "Installed" : "Install app"}</span>
          </button>
          <button
            className="round-button"
            onClick={openSettings}
            aria-label="Settings"
          >
            <Settings2 size={18} />
          </button>
        </div>
      </header>
      <main
        key={tab}
        className={`main-content page-enter ${tab === "Companion" ? "companion-page" : ""}`}
      >
        <div className="page-heading">
          <div>
            <Label>
              {tab === "Today"
                ? new Date()
                    .toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                    })
                    .toUpperCase()
                : "YOUR OMNIMATE SPACE"}
            </Label>
            <h1>{title.title}</h1>
            <p>{title.sub}</p>
          </div>
          {tab !== "Today" && tab !== "Companion" && (
            <span className="heading-glyph">
              {tab === "Scan" ? (
                <Sparkles />
              ) : tab === "Records" ? (
                <Library />
              ) : tab === "Timeline" ? (
                <Activity />
              ) : (
                <Flower2 />
              )}
            </span>
          )}
        </div>
        {tab === "Today" && (
          <>
            <div className="dashboard-grid">
              <Glass className="upcoming-card">
                <div className="card-head">
                  <Label>UPCOMING</Label>
                  <span className="card-icon terracotta">
                    <CalendarDays size={17} />
                  </span>
                </div>
                {upcoming ? (
                  <>
                    <div className="appointment-date">
                      {dateLabel(upcoming.date)}
                    </div>
                    <h2>{upcoming.title}</h2>
                    <p>
                      {upcoming.type}
                      {upcoming.time ? ` · ${upcoming.time}` : ""}
                    </p>
                    <div className="card-foot">
                      {upcoming.location || "Location not added"}
                      <button
                        className="text-link"
                        onClick={() => setTab("Timeline")}
                      >
                        Open timeline <ArrowRight size={14} />
                      </button>
                    </div>
                  </>
                ) : (
                  <Empty
                    icon={CalendarDays}
                    title="Nothing scheduled"
                    detail="Add an appointment to keep your timeline complete."
                    action={
                      <Button kind="quiet" onClick={() => setTab("Timeline")}>
                        Open timeline <ArrowRight size={14} />
                      </Button>
                    }
                  />
                )}
              </Glass>
              <Glass className="medication-card">
                <div className="card-head">
                  <Label>MEDICATION</Label>
                  <span className="card-icon sage">
                    <Activity size={17} />
                  </span>
                </div>
                {items.filter(x => x.type === "Medication").length ? (
                  items
                    .filter(x => x.type === "Medication")
                    .slice(0, 2)
                    .map(x => (
                      <div className="med-line" key={x.id}>
                        <span className="med-dot" />
                        <div>
                          <strong>{x.title}</strong>
                          <small>
                            {x.dose || "Dosage not entered"} ·{" "}
                            {x.schedule || "Schedule not entered"}
                          </small>
                        </div>
                        <span className="tracking">Tracked</span>
                      </div>
                    ))
                ) : (
                  <Empty
                    icon={Heart}
                    title="No medications tracked yet"
                    detail="Add medications to your timeline to keep your list together."
                    action={
                      <Button kind="quiet" onClick={() => openEvent()}>
                        Add a record <Plus size={14} />
                      </Button>
                    }
                  />
                )}
              </Glass>
              <Glass className="wellbeing-card">
                <div className="wellbeing-top">
                  <div>
                    <Label>A MOMENT FOR YOU</Label>
                    <h2>
                      How are you feeling
                      <br />
                      right now?
                    </h2>
                  </div>
                  <span className="sun-doodle">☼</span>
                </div>
                <div className="mood-list">
                  {moods.map(m => (
                    <button
                      key={m.name}
                      className={`mood-choice ${mood === m.name ? "selected" : ""}`}
                      onClick={() => setMood(m.name)}
                    >
                      <span>{m.face}</span>
                      <small>{m.name}</small>
                    </button>
                  ))}
                </div>
                <textarea
                  spellCheck={true}
                  autoCorrect="on"
                  autoCapitalize="sentences"
                  className="mood-note"
                  placeholder="A note for yourself, if you'd like…"
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  rows={1}
                />
                <div className="grammar-row">
                  <button
                    className="grammar-action"
                    type="button"
                    disabled={grammarBusy}
                    onClick={() => void improveGrammar(note, setNote)}
                  >
                    <Sparkles size={13} />
                    {grammarBusy ? "Improving…" : "Improve grammar"}
                  </button>
                  <small>
                    This note is sent to your configured provider only when you
                    choose this. Review edits before saving.
                  </small>
                </div>
                <div className="wellbeing-foot">
                  <span>Your check-in is just for you.</span>
                  <Button kind="solid" onClick={saveMood}>
                    Save check-in <ArrowRight size={14} />
                  </Button>
                </div>
              </Glass>
              <Glass className="journey-card">
                <div className="card-head">
                  <Label>YOUR JOURNEY</Label>
                  <span className="card-icon lavender">
                    <Activity size={17} />
                  </span>
                </div>
                <div className="journey-stats">
                  <div>
                    <strong>{items.length}</strong>
                    <small>Care entries</small>
                  </div>
                  <i />
                  <div>
                    <strong>
                      {
                        items.filter(
                          x => x.date >= new Date().toISOString().slice(0, 10)
                        ).length
                      }
                    </strong>
                    <small>Upcoming</small>
                  </div>
                  <i />
                  <div>
                    <strong>{docs.length}</strong>
                    <small>Documents</small>
                  </div>
                </div>
                <div className="journey-line">
                  <span />
                  <div>
                    <strong>
                      {items.length
                        ? "Your records are taking shape"
                        : "Your story starts when you’re ready"}
                    </strong>
                    <p>
                      {items.length
                        ? "Your care details, gathered in one place."
                        : "Add a milestone when you feel ready. Nothing is assumed."}
                    </p>
                  </div>
                </div>
                <button
                  className="text-link full-link"
                  onClick={() => setTab("Timeline")}
                >
                  View your timeline <ArrowRight size={14} />
                </button>
              </Glass>
            </div>
            <Glass className="recent-card">
              <div className="section-heading">
                <div>
                  <Label>RECENT DOCUMENTS</Label>
                  <h2>Your papers, a little more organised.</h2>
                </div>
                <Button kind="outline" onClick={() => setTab("Scan")}>
                  <Plus size={15} /> Add a document
                </Button>
              </div>
              {docs.length ? (
                docRows(docs.slice(0, 3))
              ) : (
                <Empty
                  icon={FileText}
                  title="Your documents will find a home here"
                  detail="Upload a report and OmniMate will show its text by page. AI summaries need a connected provider."
                  action={
                    <Button kind="solid" onClick={() => setTab("Scan")}>
                      <Upload size={15} /> Upload a document
                    </Button>
                  }
                />
              )}
            </Glass>
            <div className="disclaimer">
              <ShieldCheck size={15} />
              <span>
                OmniMate provides informational support and helps organise
                medical records. It does not diagnose medical conditions or
                replace professional medical advice.
              </span>
            </div>
          </>
        )}
        {tab === "Records" && (
          <div className="section-stack">
            <Glass className="toolbar-card">
              <div className="search-box">
                <Search size={17} />
                <input
                  placeholder="Search your documents"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                />
              </div>
              <select value={filter} onChange={e => setFilter(e.target.value)}>
                <option>All</option>
                {cats.map(c => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <Button kind="solid" onClick={() => setTab("Scan")}>
                <Plus size={15} /> Add document
              </Button>
            </Glass>
            <Glass className="records-panel">
              <div className="section-heading">
                <div>
                  <Label>YOUR LIBRARY</Label>
                  <h2>
                    {filteredDocs.length}{" "}
                    {filteredDocs.length === 1 ? "document" : "documents"}
                  </h2>
                </div>
                <span className="muted-caption">Stored on this device</span>
              </div>
              {filteredDocs.length ? (
                docRows(filteredDocs)
              ) : (
                <Empty
                  icon={Library}
                  title={
                    query || filter !== "All"
                      ? "No documents match"
                      : "A calmer place for your records"
                  }
                  detail={
                    query || filter !== "All"
                      ? "Try another search or category."
                      : "Upload pathology reports, tests and care documents. They stay in this browser."
                  }
                  action={
                    <Button kind="outline" onClick={() => setTab("Scan")}>
                      <Upload size={15} /> Upload a document
                    </Button>
                  }
                />
              )}
            </Glass>
            <p className="privacy-note">
              <ShieldCheck size={15} /> Your files remain in local browser
              storage. Clearing site data or using another browser may remove
              them.
            </p>
          </div>
        )}
        {tab === "Scan" && (
          <div className="scan-layout">
            <div className="section-stack">
              <Glass className="scan-intro">
                <div className="scan-badge">
                  <Sparkles size={17} /> OMNIMATE SCAN
                </div>
                <h2>Understand what’s on the page.</h2>
                <p>
                  Upload a report to extract selectable text with page
                  references. The original document stays in this browser.
                </p>
                <div className="provider-honesty">
                  <CircleHelp size={17} />
                  <span>
                    <strong>AI analysis isn’t connected.</strong> Text
                    extraction is available; no medical interpretation will be
                    generated unless you configure a provider.
                  </span>
                </div>
              </Glass>
              <Glass className="upload-card">
                {busy ? (
                  <div className="processing">
                    <LoaderCircle className="spin" />
                    <strong>Reading your document…</strong>
                    <span>Keeping page references intact</span>
                  </div>
                ) : (
                  uploadArea
                )}
              </Glass>
              <Glass className="safety-card">
                <ShieldCheck size={17} />
                <div>
                  <strong>Read with care</strong>
                  <p>
                    Text extraction can miss context, especially in scanned
                    images or complex layouts. Review the original report with
                    your care team. “Not reported” means the document did not
                    include that information—it is not a negative result.
                  </p>
                </div>
              </Glass>
            </div>
            <Glass className="findings-panel">
              <div className="section-heading">
                <div>
                  <Label>DOCUMENT REVIEW</Label>
                  <h2>{selectedDoc ? selectedDoc.name : "Your reports"}</h2>
                </div>
                {selectedDoc && (
                  <button
                    className="icon-button"
                    onClick={() => setSelectedDoc(null)}
                  >
                    <X size={17} />
                  </button>
                )}
              </div>
              {selectedDoc ? (
                <>
                  <div className="review-toolbar">
                    <span className="status-chip">{selectedDoc.status}</span>
                    <Button
                      kind="quiet"
                      onClick={() => downloadDoc(selectedDoc)}
                    >
                      <ArrowDownToLine size={14} /> Original
                    </Button>
                  </div>
                  {selectedDoc.pages?.length ? (
                    <>
                      <div className="review-note">
                        <Sparkles size={15} /> Source text only · no AI
                        interpretation
                      </div>
                      {selectedDoc.pages.map(p => (
                        <div className="page-excerpt" key={p.page}>
                          <Label>PAGE {p.page}</Label>
                          <p>
                            {p.text ||
                              "No selectable text found on this page. It may be a scanned image and needs OCR."}
                          </p>
                        </div>
                      ))}
                      <div className="finding-list">
                        <Label>FIELDS TO DISCUSS WITH YOUR CARE TEAM</Label>
                        {scanFieldEvidence(selectedDoc.pages).map(f => {
                          const key = `${selectedDoc.id}-${f.label}`;
                          return (
                            <div className="finding-row" key={f.label}>
                              <button onClick={() => addToggle(key)}>
                                <span>{f.label}</span>
                                <span
                                  className={
                                    f.found ? "found-status" : "not-reported"
                                  }
                                >
                                  {f.found
                                    ? `Found · page ${f.page} · needs review`
                                    : "Not reported in extracted text"}
                                  <ChevronDown size={14} />
                                </span>
                              </button>
                              {expanded.includes(key) && (
                                <p>
                                  {f.found ? (
                                    <>
                                      Source excerpt · page {f.page}: “
                                      {f.excerpt}” <br />
                                      Keyword match only; please verify in the
                                      original report.
                                    </>
                                  ) : (
                                    "No matching text was found in the selectable PDF text. This is not a negative finding. Check the original report and any image-only pages."
                                  )}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <Button
                        kind="outline"
                        onClick={() => exportReview(selectedDoc)}
                      >
                        <ArrowDownToLine size={14} /> Export review
                      </Button>
                    </>
                  ) : (
                    <Empty
                      icon={FileImage}
                      title={
                        selectedDoc.status.includes("OCR")
                          ? "This file needs OCR"
                          : "No text was extracted"
                      }
                      detail="The original is preserved. Scanned-page OCR requires an OCR provider that is not currently configured."
                    />
                  )}
                </>
              ) : docs.length ? (
                docRows(docs)
              ) : (
                <Empty
                  icon={FileText}
                  title="No report here yet"
                  detail="Choose a PDF to extract text and inspect page-by-page source excerpts."
                  action={
                    <Button
                      kind="outline"
                      onClick={() => fileRef.current?.click()}
                    >
                      <Upload size={15} /> Choose a report
                    </Button>
                  }
                ></Empty>
              )}
              {docs.length > 0 && !selectedDoc && (
                <div className="report-list">
                  {docs.map(d => (
                    <button
                      key={d.id}
                      className="report-pick"
                      onClick={() => setSelectedDoc(d)}
                    >
                      <span className="file-icon">
                        <FileText size={17} />
                      </span>
                      <span>
                        <strong>{d.name}</strong>
                        <small>
                          {d.status} · {dateLabel(d.uploadedAt.slice(0, 10))}
                        </small>
                      </span>
                      <ChevronRight size={17} />
                    </button>
                  ))}
                </div>
              )}
            </Glass>
          </div>
        )}
        {tab === "Companion" && (
          <div className="chat-shell">
            <div className="chat-top">
              <div className="orb-wrap">
                <span className="orb" />
                <span className="orb-ring" />
              </div>
              <div>
                <Label>YOUR COMPANION</Label>
                <h2>A place to talk things through.</h2>
                <p>
                  Warm support, at your pace. Not a therapist or a substitute
                  for the people who care for you.
                </p>
              </div>
              <Button kind="outline" onClick={openSettings}>
                <Settings2 size={15} />{" "}
                {provider.model ? "Model settings" : "Connect AI"}
              </Button>
            </div>
            <div className="chat-disclaimer">
              <ShieldCheck size={15} /> Conversations are saved only in this
              browser.{" "}
              {provider.model
                ? `Messages are sent to ${provider.model} at ${provider.url} when you choose to send them.`
                : "AI is not connected until you add a local provider in settings."}
            </div>
            <div className="chat-messages">
              {messages.length === 0 ? (
                <div className="chat-welcome">
                  <div className="welcome-mark">
                    <Flower2 size={25} />
                  </div>
                  <span className="soft-script">
                    Take a breath. There’s no rush.
                  </span>
                  <h3>What’s on your mind today?</h3>
                  <p>
                    You can share a feeling, prepare for an appointment, or
                    simply start wherever you are.
                  </p>
                  <div className="prompt-chips">
                    {[
                      "I have a lot on my mind",
                      "Help me prepare for an appointment",
                      "I just want to talk",
                    ].map(x => (
                      <button onClick={() => setInput(x)} key={x}>
                        {x}
                        <ArrowRight size={13} />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map(m => (
                  <div className={`message ${m.role}`} key={m.id}>
                    <div className="message-avatar">
                      {m.role === "assistant" ? (
                        <span className="mini-orb" />
                      ) : (
                        "S"
                      )}
                    </div>
                    <div>
                      <div className="bubble">{m.text}</div>
                      <small>
                        {new Date(m.at).toLocaleTimeString([], {
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </small>
                    </div>
                  </div>
                ))
              )}
              {busy && !replyStreaming && (
                <div className="message assistant">
                  <div className="message-avatar">
                    <span className="mini-orb" />
                  </div>
                  <div className="typing">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
              )}
              <div ref={chatEnd} />
            </div>
            <form className="chat-compose" onSubmit={askCompanion}>
              <input
                spellCheck={true}
                autoCorrect="on"
                autoCapitalize="sentences"
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Write whatever feels right…"
                aria-label="Message your companion"
              />
              <button
                type="button"
                className="icon-button"
                title="Voice input is not configured"
                onClick={() =>
                  toast.info(
                    "Voice input is not configured. You can type your message here."
                  )
                }
              >
                <Mic size={17} />
              </button>
              <button
                className="send-button"
                disabled={!input.trim() || busy}
                aria-label="Send message"
              >
                <Send size={17} />
              </button>
            </form>
            <div className="chat-bottom">
              <span>AI companion · informational support only</span>
              <button
                onClick={async () => {
                  if (confirm("Delete all local conversation messages?")) {
                    for (const m of messages) await remove("messages", m.id);
                    await refresh();
                    toast.success("Conversation cleared.");
                  }
                }}
              >
                Clear conversation
              </button>
            </div>
          </div>
        )}
        {tab === "Timeline" && (
          <div className="section-stack">
            <Glass className="timeline-hero">
              <div>
                <Label>YOUR CARE, CHRONOLOGICALLY</Label>
                <h2>
                  Nothing is assumed.
                  <br />
                  Everything is yours to add.
                </h2>
                <p>
                  Appointments, tests and milestones you enter, in one gentle
                  overview.
                </p>
              </div>
              <Button kind="solid" onClick={() => openEvent()}>
                <Plus size={15} /> Add to timeline
              </Button>
            </Glass>
            <div className="timeline-list">
              {items.length ? (
                timelineRows(items)
              ) : (
                <Glass>
                  <Empty
                    icon={CalendarDays}
                    title="Your timeline is ready when you are"
                    detail="Add appointments or milestones shared by your care team. No treatment schedule is generated."
                    action={
                      <Button kind="outline" onClick={() => openEvent()}>
                        <Plus size={15} /> Add an entry
                      </Button>
                    }
                  />
                </Glass>
              )}
            </div>
          </div>
        )}
        {tab === "Journal" && (
          <div className="journal-layout">
            <Glass className="journal-create">
              <div className="journal-flower">
                <Flower2 size={26} />
              </div>
              <Label>PRIVATE WELLBEING JOURNAL</Label>
              <h2>What would you like to remember about today?</h2>
              <p>A mood, a symptom, or a thought you want to make space for.</p>
              <div className="mood-list journal-moods">
                {moods.map(m => (
                  <button
                    key={m.name}
                    className={`mood-choice ${mood === m.name ? "selected" : ""}`}
                    onClick={() => setMood(m.name)}
                  >
                    <span>{m.face}</span>
                    <small>{m.name}</small>
                  </button>
                ))}
              </div>
              <Button
                kind="solid"
                onClick={() => {
                  setForm({
                    title: "",
                    type: "Appointment",
                    date: "",
                    time: "",
                    location: "",
                    dose: "",
                    schedule: "",
                    notes: "",
                  });
                  setModal("journal");
                }}
              >
                <Plus size={15} /> Write an entry
              </Button>
              <div className="private-note">
                <ShieldCheck size={14} /> Saved privately in this browser
              </div>
            </Glass>
            <Glass className="journal-history">
              <div className="section-heading">
                <div>
                  <Label>YOUR REFLECTIONS</Label>
                  <h2>A page at a time.</h2>
                </div>
                <span className="count-pill">{entries.length}</span>
              </div>
              {entries.length ? (
                entries.map(e => (
                  <article className="journal-entry" key={e.id}>
                    <div className="entry-date">
                      {new Date(e.date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                      <small>
                        {new Date(e.date).toLocaleDateString("en-US", {
                          year: "numeric",
                        })}
                      </small>
                    </div>
                    <div className="entry-content">
                      <span>
                        {moods.find(m => m.name === e.mood)?.face || "✦"}{" "}
                        {e.mood}
                      </span>
                      {e.symptoms && <strong>{e.symptoms}</strong>}
                      {e.note && <p>{e.note}</p>}
                      {e.sleep && <small>Sleep: {e.sleep}</small>}
                      {e.energy && <small>Energy: {e.energy}</small>}
                    </div>
                    <button
                      className="icon-button danger"
                      aria-label="Delete journal entry"
                      onClick={() =>
                        void remove("journal", e.id)
                          .then(refresh)
                          .then(() => toast.success("Journal entry deleted."))
                      }
                    >
                      <Trash2 size={15} />
                    </button>
                  </article>
                ))
              ) : (
                <Empty
                  icon={BookOpen}
                  title="Your reflections will live here"
                  detail="Only you can see entries saved in this browser."
                />
              )}
            </Glass>
          </div>
        )}
      </main>
      <nav className="bottom-nav" aria-label="Main navigation">
        {tabs.map(t => {
          const Icon = t.icon;
          return (
            <button
              key={t.name}
              onClick={() => {
                setTab(t.name);
                setSelectedDoc(null);
              }}
              className={tab === t.name ? "active" : ""}
              aria-current={tab === t.name ? "page" : undefined}
            >
              <span className="nav-icon">
                <Icon size={18} strokeWidth={tab === t.name ? 2 : 1.7} />
              </span>
              <small>{t.name}</small>
            </button>
          );
        })}
      </nav>
      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setModal(null);
          }}
        >
          <div className="modal-card">
            <div className="modal-head">
              <div>
                <Label>
                  {modal === "event"
                    ? "YOUR CARE TIMELINE"
                    : modal === "journal"
                      ? "A PRIVATE MOMENT"
                      : modal === "account"
                        ? "YOUR DATA"
                        : "AI CONNECTION"}
                </Label>
                <h2>
                  {modal === "event"
                    ? editId
                      ? "Edit your entry"
                      : "Add to your timeline"
                    : modal === "journal"
                      ? "Write a journal entry"
                      : modal === "account"
                        ? "Where your records live"
                        : "Connect your provider"}
                </h2>
              </div>
              <button className="round-button" onClick={() => setModal(null)}>
                <X size={18} />
              </button>
            </div>
            {modal === "event" && (
              <form className="modal-form" onSubmit={submitEvent}>
                <Field label="Entry title">
                  <input
                    required
                    value={form.title}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Follow-up visit"
                  />
                </Field>
                <Field label="Entry type">
                  <select
                    value={form.type}
                    onChange={e => setForm({ ...form, type: e.target.value })}
                  >
                    {[
                      "Appointment",
                      "Treatment milestone",
                      "Medication",
                      "Test",
                      "Surgery",
                      "Follow-up visit",
                      "Other",
                    ].map(x => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </Field>
                <div className="form-row">
                  <Field label="Date">
                    <input
                      type="date"
                      value={form.date}
                      onChange={e => setForm({ ...form, date: e.target.value })}
                    />
                  </Field>
                  <Field label="Time">
                    <input
                      type="time"
                      value={form.time}
                      onChange={e => setForm({ ...form, time: e.target.value })}
                    />
                  </Field>
                </div>
                <Field label="Doctor / location">
                  <input
                    value={form.location}
                    onChange={e =>
                      setForm({ ...form, location: e.target.value })
                    }
                    placeholder="Optional"
                  />
                </Field>
                {form.type === "Medication" && (
                  <>
                    <Field label="Patient-entered dosage">
                      <input
                        value={form.dose}
                        onChange={e =>
                          setForm({ ...form, dose: e.target.value })
                        }
                        placeholder="As prescribed by your clinician"
                      />
                    </Field>
                    <Field label="Schedule">
                      <input
                        value={form.schedule}
                        onChange={e =>
                          setForm({ ...form, schedule: e.target.value })
                        }
                        placeholder="Your entered schedule"
                      />
                    </Field>
                  </>
                )}
                <Field label="Notes">
                  <textarea
                    spellCheck={true}
                    autoCorrect="on"
                    autoCapitalize="sentences"
                    rows={3}
                    value={form.notes}
                    onChange={e => setForm({ ...form, notes: e.target.value })}
                    placeholder="Anything you’d like to remember"
                  />
                </Field>
                <div className="grammar-row">
                  <button
                    className="grammar-action"
                    type="button"
                    disabled={grammarBusy}
                    onClick={() =>
                      void improveGrammar(form.notes, value =>
                        setForm({ ...form, notes: value })
                      )
                    }
                  >
                    <Sparkles size={13} />
                    {grammarBusy ? "Improving…" : "Improve grammar"}
                  </button>
                  <small>
                    This note is sent to your configured provider only when you
                    choose this.
                  </small>
                </div>
                <div className="modal-actions">
                  <Button kind="quiet" onClick={() => setModal(null)}>
                    Cancel
                  </Button>
                  <button className="btn solid" type="submit">
                    {editId ? "Save changes" : "Add to timeline"}
                  </button>
                </div>
              </form>
            )}
            {modal === "journal" && (
              <form className="modal-form" onSubmit={saveJournal}>
                <Field label="A title or symptom">
                  <input
                    value={form.title}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                    placeholder="Optional"
                  />
                </Field>
                <Field label="Your note">
                  <textarea
                    spellCheck={true}
                    autoCorrect="on"
                    autoCapitalize="sentences"
                    rows={5}
                    value={form.notes}
                    onChange={e => setForm({ ...form, notes: e.target.value })}
                    placeholder="Write freely…"
                  />
                </Field>
                <div className="grammar-row">
                  <button
                    className="grammar-action"
                    type="button"
                    disabled={grammarBusy}
                    onClick={() =>
                      void improveGrammar(form.notes, value =>
                        setForm({ ...form, notes: value })
                      )
                    }
                  >
                    <Sparkles size={13} />
                    {grammarBusy ? "Improving…" : "Improve grammar"}
                  </button>
                  <small>
                    Selected text is sent to your configured provider only when
                    you choose this.
                  </small>
                </div>
                <div className="form-row">
                  <Field label="Sleep quality">
                    <select
                      value={form.schedule}
                      onChange={e =>
                        setForm({ ...form, schedule: e.target.value })
                      }
                    >
                      <option value="">Not recorded</option>
                      {["Restful", "Fair", "Interrupted", "Poor"].map(x => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Energy">
                    <select
                      value={form.dose}
                      onChange={e => setForm({ ...form, dose: e.target.value })}
                    >
                      <option value="">Not recorded</option>
                      {["Low", "Steady", "Good", "High"].map(x => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </Field>
                </div>
                <div className="modal-actions">
                  <Button kind="quiet" onClick={() => setModal(null)}>
                    Cancel
                  </Button>
                  <button className="btn solid" type="submit">
                    Save privately
                  </button>
                </div>
              </form>
            )}
            {modal === "account" && (
              <div className="modal-form">
                <div className="settings-explain">
                  <span className="provider-dot" />
                  <div>
                    <strong>Everything stays on this device</strong>
                    <p>
                      OmniMate has no account and no server. Your appointments,
                      journal, reports and conversations are kept in this
                      browser only.
                    </p>
                  </div>
                </div>
                <div className="account-benefits">
                  <Check size={16} />
                  <span>
                    Nothing is uploaded or synced. Clearing this browser’s site
                    data, or using a private window, removes these records.
                  </span>
                </div>
                <div className="modal-actions">
                  <Button kind="quiet" onClick={() => setModal(null)}>
                    Close
                  </Button>
                  <Button
                    kind="outline"
                    onClick={() => {
                      setModal(null);
                      setTab("Today");
                    }}
                  >
                    Back to my space
                  </Button>
                </div>
              </div>
            )}
            {modal === "settings" && (
              <div className="modal-form">
                <div className="motion-option">
                  <div>
                    <strong>Moving background</strong>
                    <p>Soft color drift only</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={motionEnabled}
                    className={`motion-switch ${motionEnabled ? "on" : ""}`}
                    onClick={() => void setMotion(!motionEnabled)}
                  >
                    <span />
                  </button>
                </div>
                <div className="settings-explain">
                  <span className="provider-dot" />
                  <div>
                    <strong>
                      {provider.model
                        ? "Provider configured"
                        : "No AI provider connected"}
                    </strong>
                    <p>
                      Connect a local Ollama server with its OpenAI-compatible
                      endpoint. This app sends conversation text when you send a
                      message, or note text only when you choose Improve
                      grammar.
                    </p>
                  </div>
                </div>
                <Field label="OpenAI-compatible base URL">
                  <input
                    value={provider.url}
                    onChange={e =>
                      setProvider({ ...provider, url: e.target.value })
                    }
                    placeholder="http://localhost:11434/v1"
                  />
                </Field>
                <Field label="Model name">
                  <input
                    value={provider.model}
                    onChange={e =>
                      setProvider({ ...provider, model: e.target.value })
                    }
                    placeholder="e.g. llama3.2"
                  />
                </Field>
                <p className="settings-warning">
                  No API key is stored here. Browser access may require CORS
                  configuration on your local provider. If it cannot be reached,
                  OmniMate will show an error; your note stays unchanged and
                  sent chat messages remain saved locally.
                </p>
                <div className="modal-actions">
                  <Button kind="quiet" onClick={() => setModal(null)}>
                    Close
                  </Button>
                  <Button
                    kind="outline"
                    onClick={() => {
                      setProvider({
                        url: "http://localhost:11434/v1",
                        model: "",
                      });
                      void setSetting("provider", {
                        url: "http://localhost:11434/v1",
                        model: "",
                      });
                      toast.success("Provider settings cleared.");
                    }}
                  >
                    Disconnect
                  </Button>
                  <button
                    className="btn solid"
                    onClick={async () => {
                      await setSetting("provider", provider);
                      setModal(null);
                      toast.success(
                        provider.model
                          ? "Provider settings saved on this device."
                          : "AI remains unconnected until a model is added."
                      );
                    }}
                  >
                    Save settings
                  </button>
                </div>
                <div className="settings-divider" />
                <button
                  className="clear-data"
                  onClick={async () => {
                    if (
                      confirm(
                        "Permanently delete all OmniMate data saved in this browser, including documents and conversations? This cannot be undone."
                      )
                    ) {
                      await clearAll();
                      setSelectedDoc(null);
                      setModal(null);
                      await refresh();
                      toast.success("All local data cleared.");
                    }
                  }}
                >
                  <Trash2 size={15} /> Delete all local OmniMate data
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      <footer className="site-footer">
        Care, connected. <span>·</span> An informational companion, not a
        substitute for your care team.
      </footer>
    </div>
  );
}
