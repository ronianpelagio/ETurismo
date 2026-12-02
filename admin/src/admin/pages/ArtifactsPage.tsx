import React, { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import {
  Boxes,
  ImageIcon,
  Pencil,
  Plus,
  Trash2,
  Volume2,
  Globe,
  Mic,
  UploadCloud,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Calendar,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Gauge,
  QrCode,
  Download,
  Printer,
} from "lucide-react";
import QRCode from "qrcode";
import { supabase } from "../services/supabase";
import { sendPushNotification } from "../services/pushNotificationService";
import { Artifact, ArtifactTranslation } from "../types";
import PageHeader from "../components/PageHeader";
import EmptyState from "../components/EmptyState";
import { Skeleton } from "../components/LoadingSkeleton";
import Modal, { ConfirmModal } from "../components/Modal";
import ArtifactFormProgress from "../components/ArtifactFormProgress";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { translateAllLanguages } from "../utils/ArtifactUtil";
import ModelViewerPreview from "../components/ModelViewerPreview";
import {
  ARTIFACT_CATEGORIES as CATEGORIES,
  ARTIFACT_LANGUAGES as LANGUAGES,
  type ArtifactLanguageCode as LangCode,
} from "../features/artifacts/config";
import {
  MAX_ARTIFACT_MODEL_SIZE_BYTES,
  dataUrlToBlob,
  generateArtifactAudio as generateAudioViaAPI,
  uploadArtifactImage as uploadImage,
  uploadArtifactModel as uploadModel,
  upsertArtifactTranslation as upsertTranslation,
} from "../services/artifactService";

// â”€â”€â”€ Constants â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const PAGE_SIZE = 8;

// Supabase artifacts use UUID primary keys.
const isValidArtifactId = (id: unknown): id is string =>
  typeof id === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

// Azure Speech voice choices for languages supported by its Edge Function.
const AZURE_VOICES: Record<
  LangCode,
  { name: string; description: string; gender: string }[]
> = {
  en: [
    { name: "en-US-JennyNeural", description: "Jenny", gender: "Female" },
    { name: "en-US-GuyNeural", description: "Guy", gender: "Male" },
  ],
  fil: [
    {
      name: "fil-PH-BlessicaNeural",
      description: "Blessica",
      gender: "Female",
    },
    { name: "fil-PH-AngeloNeural", description: "Angelo", gender: "Male" },
  ],
  ceb: [],
  ilo: [],
  hil: [],
  ja: [
    { name: "ja-JP-NanamiNeural", description: "Nanami", gender: "Female" },
    { name: "ja-JP-KeitaNeural", description: "Keita", gender: "Male" },
  ],
  es: [
    { name: "es-ES-ElviraNeural", description: "Elvira", gender: "Female" },
    { name: "es-ES-AlvaroNeural", description: "Alvaro", gender: "Male" },
  ],
  ko: [
    { name: "ko-KR-SunHiNeural", description: "SunHi", gender: "Female" },
    { name: "ko-KR-InJoonNeural", description: "InJoon", gender: "Male" },
  ],
};

// â”€â”€â”€ Form â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const emptyForm = {
  name: "",
  category: CATEGORIES[0] as string,
  image_url: "",
  image_file: null as File | null,
  model_url: "",
  model_file: null as File | null,
  created_at: "",
  creator: "",
  historical_significance: "",
  // per-lang translation fields
  name_en: "",
  name_fil: "",
  name_ceb: "",
  name_ilo: "",
  name_hil: "",
  name_ja: "",
  name_es: "",
  name_ko: "",
  desc_en: "",
  desc_fil: "",
  desc_ceb: "",
  desc_ilo: "",
  desc_hil: "",
  desc_ja: "",
  desc_es: "",
  desc_ko: "",
  hist_en: "",
  hist_fil: "",
  hist_ceb: "",
  hist_ilo: "",
  hist_hil: "",
  hist_ja: "",
  hist_es: "",
  hist_ko: "",
};
type AForm = typeof emptyForm;

// keyed by lang code: audio_url from artifact_translations
type AudioMap = Partial<Record<LangCode, string>>;
type QrArtifact = Pick<Artifact, "id" | "name" | "qr_value" | "created_at">;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function LoadingProgress({ label, value }: { label: string; value: number }) {
  const progress = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div className="space-y-1.5" role="status" aria-live="polite">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="truncate text-muted-foreground">{label}</span>
        <span className="shrink-0 font-medium tabular-nums">{progress}%</span>
      </div>
      <Progress value={progress} aria-label={label} className="h-2" />
    </div>
  );
}

function useEstimatedProgress(
  active: boolean,
  setProgress: React.Dispatch<React.SetStateAction<number>>,
) {
  useEffect(() => {
    if (!active) return;

    const timer = window.setInterval(() => {
      setProgress((current) => {
        if (current >= 90) return current;
        const increment = Math.max(1, Math.ceil((90 - current) * 0.05));
        return Math.min(90, current + increment);
      });
    }, 400);

    return () => window.clearInterval(timer);
  }, [active, setProgress]);
}

// â”€â”€â”€ Audio Control Panel â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

interface AudioControlPanelProps {
  artifactName: string;
  langLabel: string;
  langFlag: string;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  onPlayPause: () => void;
  onSkipBack: () => void;
  onSkipForward: () => void;
  onSeek: (t: number) => void;
  onRateChange: (r: number) => void;
  onClose: () => void;
  panelRef: React.RefObject<HTMLDivElement>;
}

function formatTime(s: number) {
  if (!isFinite(s) || isNaN(s)) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

const RATE_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

function AudioControlPanel({
  artifactName,
  langLabel,
  langFlag,
  isPlaying,
  currentTime,
  duration,
  playbackRate,
  onPlayPause,
  onSkipBack,
  onSkipForward,
  onSeek,
  onRateChange,
  onClose,
  panelRef,
}: AudioControlPanelProps) {
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <motion.div
      ref={panelRef}
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.97 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className="fixed bottom-6 left-1/2 z-50 w-[360px] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-border bg-card shadow-2xl"
      style={{ backdropFilter: "blur(12px)" }}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <Volume2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
          <span className="truncate text-xs font-semibold text-foreground">
            {artifactName}
          </span>
          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
            {langFlag} {langLabel}
          </span>
        </div>
        <button
          onClick={onClose}
          className="ml-2 shrink-0 rounded-lg p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          title="Close & stop"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Progress bar */}
      <div className="px-4 pt-3">
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.5}
          value={currentTime}
          onChange={(e) => onSeek(parseFloat(e.target.value))}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-muted accent-emerald-500"
        />
        <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between px-4 pb-3 pt-1">
        {/* Skip back 15s */}
        <button
          onClick={onSkipBack}
          className="flex flex-col items-center gap-0.5 rounded-xl p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          title="Back 15s"
        >
          <SkipBack className="h-4 w-4" />
          <span className="text-[9px]">15s</span>
        </button>

        {/* Play / Pause */}
        <button
          onClick={onPlayPause}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-foreground text-background shadow-md transition hover:scale-105 active:scale-95"
          title={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? (
            <Pause className="h-5 w-5" />
          ) : (
            <Play className="ml-0.5 h-5 w-5" />
          )}
        </button>

        {/* Skip forward 15s */}
        <button
          onClick={onSkipForward}
          className="flex flex-col items-center gap-0.5 rounded-xl p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          title="Forward 15s"
        >
          <SkipForward className="h-4 w-4" />
          <span className="text-[9px]">15s</span>
        </button>

        {/* Playback rate */}
        <div className="flex items-center gap-1">
          <Gauge className="h-3 w-3 text-muted-foreground" />
          <div className="flex gap-0.5">
            {RATE_OPTIONS.map((r) => (
              <button
                key={r}
                onClick={() => onRateChange(r)}
                className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium transition
                  ${
                    playbackRate === r
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
              >
                {r === 1 ? "1Ã—" : `${r}Ã—`}
              </button>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// â”€â”€â”€ Main Component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export default function ArtifactsPage() {
  const { t } = useTranslation();
  const [items, setItems] = useState<Artifact[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [addedFrom, setAddedFrom] = useState("");
  const [addedTo, setAddedTo] = useState("");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [listError, setListError] = useState<string | null>(null);
  const [qrManagerOpen, setQrManagerOpen] = useState(false);
  const [qrArtifacts, setQrArtifacts] = useState<QrArtifact[]>([]);
  const [selectedQrIds, setSelectedQrIds] = useState<Set<string>>(new Set());
  const [qrLoading, setQrLoading] = useState(false);
  const [qrExporting, setQrExporting] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);

  // translations keyed by artifact_id -> lang -> ArtifactTranslation
  const [txMap, setTxMap] = useState<
    Record<string, Record<string, ArtifactTranslation>>
  >({});
  // audio map for currently editing artifact
  const [audioMap, setAudioMap] = useState<AudioMap>({});

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [txIds, setTxIds] = useState<Partial<Record<LangCode, string>>>({});
  const [form, setForm] = useState<AForm>(emptyForm);
  const [imagePreview, setImagePreview] = useState("");
  const [modelPreview, setModelPreview] = useState("");
  const [modalStep, setModalStep] = useState<1 | 2 | 3>(1);
  const [reviewQrPreview, setReviewQrPreview] = useState("");
  const [activeLang, setActiveLang] = useState<LangCode>("en");
  const [saving, setSaving] = useState(false);
  const [saveStep, setSaveStep] = useState("");
  const [saveProgress, setSaveProgress] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [deleteItem, setDeleteItem] = useState<Artifact | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [translating, setTranslating] = useState(false);
  const [translateStep, setTranslateStep] = useState("");
  const [translateProgress, setTranslateProgress] = useState(0);

  const [audioSaving, setAudioSaving] = useState(false);
  const [audioStep, setAudioStep] = useState("");
  const [audioProgress, setAudioProgress] = useState(0);
  const [generatingAll, setGeneratingAll] = useState(false);
  const [audioStatus, setAudioStatus] = useState<Record<string, string>>({});

  useEstimatedProgress(saving, setSaveProgress);
  useEstimatedProgress(translating, setTranslateProgress);
  useEstimatedProgress(audioSaving || generatingAll, setAudioProgress);

  useEffect(() => {
    if (!modelPreview.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(modelPreview);
  }, [modelPreview]);

  useEffect(() => {
    if (!showModal) setModelPreview("");
  }, [showModal]);

  const [availableVoices, setAvailableVoices] = useState<any[]>([]);
  const [selectedVoice, setSelectedVoice] = useState("");
  const [speakingRate, setSpeakingRate] = useState(1.0);
  const [showVoiceControls, setShowVoiceControls] = useState(false);

  // â”€â”€ Admin audio player state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioRafRef = useRef<number>(0);
  const panelRef = useRef<HTMLDivElement>(null!);

  // key = `${artifactId}:${langCode}` of the currently playing audio
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [playingMeta, setPlayingMeta] = useState<{
    artifactName: string;
    langLabel: string;
    langFlag: string;
  } | null>(null);
  const [audioIsPlaying, setAudioIsPlaying] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDurationState, setAudioDurationState] = useState(0);
  const [audioPlaybackRate, setAudioPlaybackRate] = useState(1);

  // â”€â”€ Fetch â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  useEffect(() => {
    const voices = AZURE_VOICES[activeLang];
    setAvailableVoices(voices);
    setSelectedVoice(voices[0]?.name ?? "");
  }, [activeLang]);

  useEffect(() => {
    if (modalStep !== 3) return;
    let active = true;
    const qrValue = editingId || form.name.trim() || "artifact-preview";

    void QRCode.toDataURL(qrValue).then((url) => {
      if (active) setReviewQrPreview(url);
    });

    return () => {
      active = false;
    };
  }, [editingId, form.name, modalStep]);

  const fetchData = useCallback(
    async (p: number) => {
      setLoading(true);
      setListError(null);
      try {
        const offset = (p - 1) * PAGE_SIZE;
        let artifactsQuery = supabase
          .from("artifacts")
          .select("*", { count: "exact" })
          .order("created_at", { ascending: sortOrder === "oldest" });
        if (query.trim())
          artifactsQuery = artifactsQuery.ilike("name", `%${query.trim()}%`);
        if (category !== "all")
          artifactsQuery = artifactsQuery.eq("category", category);
        if (addedFrom) {
          artifactsQuery = artifactsQuery.gte(
            "created_at",
            new Date(`${addedFrom}T00:00:00`).toISOString(),
          );
        }
        if (addedTo) {
          const endExclusive = new Date(`${addedTo}T00:00:00`);
          endExclusive.setDate(endExclusive.getDate() + 1);
          artifactsQuery = artifactsQuery.lt(
            "created_at",
            endExclusive.toISOString(),
          );
        }
        const { data, count, error } = await artifactsQuery.range(
          offset,
          offset + PAGE_SIZE - 1,
        );
        if (error) throw error;
        const arts = (data || []) as Artifact[];
        setItems(arts);
        setTotal(count || 0);

        // fetch translations for this page
        if (arts.length > 0) {
          const ids = arts.map((a) => a.id);
          const { data: txData } = await supabase
            .from("artifact_translations")
            .select("*")
            .in("artifact_id", ids);
          const map: Record<string, Record<string, ArtifactTranslation>> = {};
          for (const tx of (txData || []) as ArtifactTranslation[]) {
            if (!map[tx.artifact_id]) map[tx.artifact_id] = {};
            map[tx.artifact_id][tx.language_code] = tx;
          }
          setTxMap(map);
        }
      } catch (e: any) {
        setListError(e.message);
      } finally {
        setLoading(false);
      }
    },
    [query, category, addedFrom, addedTo, sortOrder],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchData(page);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [fetchData, page]);

  const filtered = items;

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const openQrManager = async () => {
    setQrManagerOpen(true);
    setQrLoading(true);
    setQrError(null);
    setSelectedQrIds(new Set());
    try {
      const allArtifacts: QrArtifact[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await supabase
          .from("artifacts")
          .select("id, name, qr_value, created_at")
          .order("created_at", { ascending: false })
          .range(offset, offset + 999);
        if (error) throw error;
        const batch = (data || []) as QrArtifact[];
        allArtifacts.push(...batch);
        if (batch.length < 1000) break;
      }
      setQrArtifacts(allArtifacts);
    } catch (error) {
      setQrError(
        error instanceof Error
          ? error.message
          : "Could not load artifact QR codes.",
      );
    } finally {
      setQrLoading(false);
    }
  };

  const buildQrSheet = async (artifacts: QrArtifact[]) => {
    const cards = await Promise.all(
      artifacts.map(async (artifact) => {
        const value =
          artifact.qr_value ||
          `${window.location.origin}/artifact/${artifact.id}`;
        const dataUrl = await QRCode.toDataURL(value);
        return `<article><img src="${dataUrl}" alt="QR code for ${escapeHtml(artifact.name)}"><h2>${escapeHtml(artifact.name)}</h2><p>${escapeHtml(artifact.id)}</p></article>`;
      }),
    );
    return `<!doctype html><html><head><meta charset="utf-8"><title>Artifact QR codes</title><style>
      body{font-family:Arial,sans-serif;color:#171717;margin:24px}
      h1{font-size:20px;margin:0 0 20px}
      main{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:18px}
      article{break-inside:avoid;text-align:center;border:1px solid #ddd;border-radius:10px;padding:14px}
      img{width:150px;height:150px;object-fit:contain}
      h2{font-size:14px;margin:8px 0 4px;overflow-wrap:anywhere}
      p{font-size:9px;color:#666;margin:0;overflow-wrap:anywhere}
      @media print{body{margin:10mm}main{grid-template-columns:repeat(3,1fr);gap:10px}article{padding:8px}img{width:125px;height:125px}}
    </style></head><body><h1>Artifact QR codes (${artifacts.length})</h1><main>${cards.join("")}</main></body></html>`;
  };

  const getSelectedQrArtifacts = () =>
    qrArtifacts.filter((artifact) => selectedQrIds.has(artifact.id));

  const handleDownloadQrSheet = async () => {
    const selected = getSelectedQrArtifacts();
    if (!selected.length) return;
    setQrExporting(true);
    setQrError(null);
    try {
      const blob = new Blob([await buildQrSheet(selected)], {
        type: "text/html;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `artifact-qr-codes-${selected.length}.html`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setQrError(
        error instanceof Error
          ? error.message
          : "Could not create the QR download.",
      );
    } finally {
      setQrExporting(false);
    }
  };

  const handlePrintQrSheet = async () => {
    const selected = getSelectedQrArtifacts();
    if (!selected.length) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      setQrError("Allow pop-ups to print the QR codes.");
      return;
    }
    setQrExporting(true);
    setQrError(null);
    try {
      printWindow.document.write(await buildQrSheet(selected));
      printWindow.document.close();
      printWindow.focus();
      window.setTimeout(() => printWindow.print(), 250);
    } catch (error) {
      printWindow.close();
      setQrError(
        error instanceof Error
          ? error.message
          : "Could not prepare QR codes for printing.",
      );
    } finally {
      setQrExporting(false);
    }
  };

  // â”€â”€ Modal helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  const openCreate = () => {
    setEditingId(null);
    setTxIds({});
    setForm(emptyForm);
    setImagePreview("");
    setModelPreview("");
    setActiveLang("en");
    setModalStep(1);
    setFormError(null);
    setSaveProgress(0);
    setTranslateProgress(0);
    setAudioProgress(0);
    setAudioMap({});
    setShowModal(true);
  };

  const openEdit = async (a: Artifact) => {
    setEditingId(a.id);
    setModalStep(1);
    setActiveLang("en");
    setImagePreview(a.image_url || "");
    setModelPreview(a.model_url || "");
    setFormError(null);
    setSaveProgress(0);
    setTranslateProgress(0);
    setAudioProgress(0);

    // load translations
    const { data: txData } = await supabase
      .from("artifact_translations")
      .select("*")
      .eq("artifact_id", a.id);
    const txs = (txData || []) as ArtifactTranslation[];
    const byLang: Partial<Record<LangCode, ArtifactTranslation>> = {};
    const ids: Partial<Record<LangCode, string>> = {};
    for (const tx of txs) {
      byLang[tx.language_code as LangCode] = tx;
      ids[tx.language_code as LangCode] = tx.id;
    }
    setTxIds(ids);
    setAudioMap(
      Object.fromEntries(
        Object.entries(byLang)
          .filter(([, v]) => v?.audio_url)
          .map(([k, v]) => [k, v!.audio_url!]),
      ) as AudioMap,
    );

    setForm({
      name: a.name,
      category: a.category || CATEGORIES[0],
      image_url: a.image_url || "",
      image_file: null,
      model_url: a.model_url || "",
      model_file: null,
      created_at: a.created_at
        ? new Date(a.created_at).toISOString().slice(0, 10)
        : "",
      creator: a.creator || "",
      historical_significance: a.Historical_Significance || "",
      name_en: byLang.en?.name || a.name,
      name_fil: byLang.fil?.name || "",
      name_ceb: byLang.ceb?.name || "",
      name_ilo: byLang.ilo?.name || "",
      name_hil: byLang.hil?.name || "",
      name_ja: byLang.ja?.name || "",
      name_es: byLang.es?.name || "",
      name_ko: byLang.ko?.name || "",
      desc_en: byLang.en?.description || "",
      desc_fil: byLang.fil?.description || "",
      desc_ceb: byLang.ceb?.description || "",
      desc_ilo: byLang.ilo?.description || "",
      desc_hil: byLang.hil?.description || "",
      desc_ja: byLang.ja?.description || "",
      desc_es: byLang.es?.description || "",
      desc_ko: byLang.ko?.description || "",
      hist_en:
        byLang.en?.historical_significance || a.Historical_Significance || "",
      hist_fil: byLang.fil?.historical_significance || "",
      hist_ceb: byLang.ceb?.historical_significance || "",
      hist_ilo: byLang.ilo?.historical_significance || "",
      hist_hil: byLang.hil?.historical_significance || "",
      hist_ja: byLang.ja?.historical_significance || "",
      hist_es: byLang.es?.historical_significance || "",
      hist_ko: byLang.ko?.historical_significance || "",
    });
    setShowModal(true);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setForm((f) => ({ ...f, image_file: file }));
    setImagePreview(URL.createObjectURL(file));
  };

  const handleModelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".glb")) {
      setFormError("3D models must be uploaded as .glb files.");
      e.currentTarget.value = "";
      return;
    }
    if (file.size > MAX_ARTIFACT_MODEL_SIZE_BYTES) {
      setFormError("3D models must be 250 MB or smaller.");
      e.currentTarget.value = "";
      return;
    }
    setFormError(null);
    setForm((current) => ({ ...current, model_file: file }));
    setModelPreview(URL.createObjectURL(file));
  };

  // â”€â”€ Translate â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  const handleTranslate = async () => {
    if (!form.name.trim()) {
      toast.warning("Enter an English name first.");
      return;
    }
    if (!form.desc_en.trim()) {
      toast.warning("Enter an English description first.");
      return;
    }
    setTranslating(true);
    setTranslateStep("Starting translation...");
    setTranslateProgress(0);
    let completed = false;
    try {
      const result = await translateAllLanguages(
        form.name,
        form.desc_en,
        setTranslateStep,
        "user@example.com",
        form.historical_significance || undefined,
      );
      setForm((f) => ({
        ...f,
        name_fil: result.name_fil || f.name_fil,
        name_ceb: result.name_ceb || f.name_ceb,
        name_ilo: result.name_ilo || f.name_ilo,
        name_hil: result.name_hil || f.name_hil,
        name_ja: result.name_ja || f.name_ja,
        name_es: result.name_es || f.name_es,
        name_ko: result.name_ko || f.name_ko,
        desc_fil: result.description_fil || f.desc_fil,
        desc_ceb: result.description_ceb || f.desc_ceb,
        desc_ilo: result.description_ilo || f.desc_ilo,
        desc_hil: result.description_hil || f.desc_hil,
        desc_ja: result.description_ja || f.desc_ja,
        desc_es: result.description_es || f.desc_es,
        desc_ko: result.description_ko || f.desc_ko,
        hist_en: result.historical_significance_en || f.hist_en,
        hist_fil: result.historical_significance_fil || f.hist_fil,
        hist_ceb: result.historical_significance_ceb || f.hist_ceb,
        hist_ilo: result.historical_significance_ilo || f.hist_ilo,
        hist_hil: result.historical_significance_hil || f.hist_hil,
        hist_ja: result.historical_significance_ja || f.hist_ja,
        hist_es: result.historical_significance_es || f.hist_es,
        hist_ko: result.historical_significance_ko || f.hist_ko,
      }));
      completed = true;
      toast.success("Translations completed!");
    } catch (e: any) {
      toast.error(`Translation error: ${e.message}`);
    } finally {
      setTranslating(false);
      setTranslateStep("");
      setTranslateProgress(completed ? 100 : 0);
      if (completed) {
        window.setTimeout(() => setTranslateProgress(0), 2000);
      }
    }
  };

  // â”€â”€ Audio â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  const setAudioStatusFor = (
    lang: string,
    status: string,
    clearAfter = 3000,
  ) => {
    setAudioStatus((p) => ({ ...p, [lang]: status }));
    if (clearAfter > 0)
      setTimeout(
        () =>
          setAudioStatus((p) => {
            const n = { ...p };
            delete n[lang];
            return n;
          }),
        clearAfter,
      );
  };

  const handleSaveAudio = async (langCode: LangCode) => {
    if (!isValidArtifactId(editingId)) {
      console.error("Invalid artifact ID:", editingId);
      toast.error("Invalid artifact ID. Save the artifact and reopen it.");
      return;
    }
    const text = form[`desc_${langCode}` as keyof AForm] as string;
    if (!text?.trim()) {
      toast.warning(
        `No ${LANGUAGES.find((l) => l.code === langCode)?.label} description yet.`,
      );
      return;
    }
    setAudioSaving(true);
    setAudioStep(`Generating ${langCode.toUpperCase()} audioâ€¦`);
    setAudioProgress(0);
    setAudioStatusFor(langCode, "generating", 0);
    let completed = false;
    try {
      const result = await generateAudioViaAPI(
        editingId,
        text,
        langCode,
        selectedVoice,
        speakingRate,
      );
      if (result.success) {
        setAudioMap((p) => ({ ...p, [langCode]: result.audioUrl }));
        setAudioStatusFor(langCode, "success");
        completed = true;
        toast.success(
          `Audio for ${LANGUAGES.find((l) => l.code === langCode)?.label} saved!`,
        );
      } else {
        throw new Error(result.error || "Audio generation failed");
      }
    } catch (e: any) {
      console.error(`Audio generation error for ${langCode}:`, e);
      setAudioStatusFor(langCode, "error");
      toast.error(`Audio error: ${e.message}`);
    } finally {
      setAudioSaving(false);
      setAudioStep("");
      setAudioProgress(completed ? 100 : 0);
      if (completed) {
        window.setTimeout(() => setAudioProgress(0), 2000);
      }
    }
  };

  const handleGenerateAllAudio = async () => {
    if (!isValidArtifactId(editingId)) {
      console.error("Invalid artifact ID:", editingId);
      toast.error("Invalid artifact ID. Save the artifact and reopen it.");
      return;
    }
    const pairs: [LangCode, string][] = [
      ["en", form.desc_en],
      ["fil", form.desc_fil],
      ["ceb", form.desc_ceb],
      ["ilo", form.desc_ilo],
      ["hil", form.desc_hil],
      ["ja", form.desc_ja],
      ["es", form.desc_es],
      ["ko", form.desc_ko],
    ].filter(([, t]) => (t as string).trim()) as [LangCode, string][];
    if (!pairs.length) {
      toast.warning("No descriptions to generate audio from.");
      return;
    }
    setGeneratingAll(true);
    setAudioProgress(0);
    let ok = 0,
      fail = 0;
    for (const [lang, text] of pairs) {
      setAudioStep(`Generating ${lang.toUpperCase()} audioâ€¦`);
      setAudioStatusFor(lang, "generating", 0);
      try {
        const r = await generateAudioViaAPI(
          editingId,
          text,
          lang,
          selectedVoice,
          speakingRate,
        );
        setAudioMap((p) => ({ ...p, [lang]: r.audioUrl }));
        setAudioStatusFor(lang, "success");
        ok++;
      } catch {
        setAudioStatusFor(lang, "error");
        fail++;
      }
    }
    setAudioProgress(100);
    setGeneratingAll(false);
    setAudioStep("");
    window.setTimeout(() => setAudioProgress(0), 2000);
    if (ok > 0) {
      const message = `${ok} audio file(s) generated!${fail ? ` (${fail} failed)` : ""}`;
      if (fail > 0) toast.warning(message);
      else toast.success(message);
      await fetchData(page);
    } else toast.error(`Failed to generate ${fail} audio file(s).`);
  };

  // â”€â”€ Save artifact â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  const handleSaveArtifact = async () => {
    if (!form.name.trim()) {
      setFormError("Name is required.");
      return;
    }
    setSaving(true);
    setSaveStep("Saving artifactâ€¦");
    setSaveProgress(0);
    setFormError(null);
    try {
      const payload = {
        name: form.name,
        category: form.category,
        image_url: form.image_url || null,
        model_url: form.model_url || null,
        creator: form.creator || null,
        Historical_Significance: form.historical_significance || null,
        created_at: form.created_at
          ? new Date(form.created_at).toISOString()
          : new Date().toISOString(),
      };

      let artifactId = editingId!;
      let finalImageUrl = form.image_url || null;
      if (editingId) {
        const { error } = await supabase
          .from("artifacts")
          .update(payload)
          .eq("id", editingId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("artifacts")
          .insert(payload)
          .select()
          .single();
        if (error) throw error;
        artifactId = data.id;
      }

      if (!isValidArtifactId(artifactId)) {
        throw new Error("Artifact save returned an invalid UUID.");
      }
      setSaveProgress((progress) => Math.max(progress, 15));

      if (form.image_file) {
        setSaveStep("Uploading imageâ€¦");

        const url = await uploadImage(artifactId, form.image_file);

        finalImageUrl = url;

        const { error: imageUpdateError } = await supabase
          .from("artifacts")
          .update({ image_url: url })
          .eq("id", artifactId);

        if (imageUpdateError) throw imageUpdateError;
      }
      if (form.model_file) {
        setSaveStep("Uploading 3D model…");
        const url = await uploadModel(artifactId, form.model_file);
        const { error: modelUpdateError } = await supabase
          .from("artifacts")
          .update({ model_url: url })
          .eq("id", artifactId);
        if (modelUpdateError) throw modelUpdateError;
      }
      setSaveProgress((progress) => Math.max(progress, 30));

      // QR code
      setSaveStep("Generating QR codeâ€¦");
      const qrValue = `${window.location.origin}/artifact/${artifactId}`;
      const qrDataUrl = await QRCode.toDataURL(qrValue);
      const { error: qrErr } = await supabase.storage
        .from("qrcode")
        .upload(`${artifactId}.png`, dataUrlToBlob(qrDataUrl), {
          contentType: "image/png",
          upsert: true,
        });
      if (!qrErr) {
        const { data: qrPub } = supabase.storage
          .from("qrcode")
          .getPublicUrl(`${artifactId}.png`);
        await supabase
          .from("artifacts")
          .update({ qr_code: qrPub.publicUrl, qr_value: qrValue })
          .eq("id", artifactId);
      }
      setSaveProgress((progress) => Math.max(progress, 40));

      // Upsert translations
      setSaveStep("Saving translationsâ€¦");
      const langs: LangCode[] = [
        "en",
        "fil",
        "ceb",
        "ilo",
        "hil",
        "ja",
        "es",
        "ko",
      ];
      const translationCount = langs.filter((lang) => {
        const name =
          (form[`name_${lang}` as keyof AForm] as string) ||
          (lang === "en" ? form.name : "");
        const desc = form[`desc_${lang}` as keyof AForm] as string;
        return Boolean(name || desc);
      }).length;
      let completedTranslations = 0;
      for (const lang of langs) {
        const name =
          (form[`name_${lang}` as keyof AForm] as string) ||
          (lang === "en" ? form.name : "");
        const desc = form[`desc_${lang}` as keyof AForm] as string;
        const hist = form[`hist_${lang}` as keyof AForm] as string;
        if (!name && !desc) continue;
        const { error: translationError } = await upsertTranslation(
          artifactId,
          lang,
          name || form.name,
          desc,
          txIds[lang],
          hist || undefined,
        );
        if (translationError) {
          throw new Error(
            `Failed to save ${lang.toUpperCase()} translation: ${translationError.message}`,
          );
        }
        completedTranslations += 1;
        setSaveProgress((progress) =>
          Math.max(
            progress,
            40 +
              Math.round(
                (completedTranslations / Math.max(translationCount, 1)) * 25,
              ),
          ),
        );
      }

      // Generate audio for new artifacts
      const audioErrors: string[] = [];
      if (!editingId) {
        // Small delay to ensure translation records are committed to database
        await new Promise((resolve) => setTimeout(resolve, 500));

        setSaveStep("Generating audioâ€¦");
        setSaveProgress((progress) => Math.max(progress, 65));
        const audioCount = langs.filter((lang) =>
          (form[`desc_${lang}` as keyof AForm] as string)?.trim(),
        ).length;
        let completedAudio = 0;
        for (const lang of langs) {
          const text = form[`desc_${lang}` as keyof AForm] as string;
          if (text?.trim()) {
            try {
              setSaveStep(`Generating ${lang.toUpperCase()} audioâ€¦`);
              const result = await generateAudioViaAPI(
                artifactId,
                text,
                lang,
                selectedVoice,
                speakingRate,
              );
              if (!result.success) {
                console.error(`Audio generation failed for ${lang}:`, result);
                audioErrors.push(
                  `${lang.toUpperCase()}: ${result.error || "Unknown error"}`,
                );
              }
            } catch (error: any) {
              console.error(`Audio generation error for ${lang}:`, error);
              audioErrors.push(`${lang.toUpperCase()}: ${error.message}`);
            }
            completedAudio += 1;
            setSaveProgress((progress) =>
              Math.max(
                progress,
                70 +
                  Math.round((completedAudio / Math.max(audioCount, 1)) * 25),
              ),
            );
          }
        }
        if (audioErrors.length > 0) {
          console.warn("Some audio generation failed:", audioErrors);
          // Don't fail the save, just log the errors
        }
      } else {
        setSaveProgress((progress) => Math.max(progress, 90));
      }

      if (!editingId) {
        try {
          await sendPushNotification({
            title: form.name,
            body: "A new artifact has been added to the Sacred Heritage Collection.",
            image: finalImageUrl,
            data: {
              type: "artifact",
              id: artifactId,
              image_url: finalImageUrl,
            },
          });
        } catch (pushError) {
          toast.warning("Artifact saved, but its push notification failed.");
          console.warn(
            "Artifact created, but push delivery failed:",
            pushError,
          );
        }
      }

      setSaveProgress(100);
      setSaveStep("Saved successfully");
      await new Promise((resolve) => window.setTimeout(resolve, 500));
      setShowModal(false);
      await fetchData(page);
      toast.success("Artifact saved!", {
        description:
          audioErrors.length > 0
            ? `Audio could not be generated for ${audioErrors.length} language(s).`
            : undefined,
      });
    } catch (e: any) {
      setSaveProgress(0);
      setFormError(e.message);
      toast.error(`Could not save artifact: ${e.message}`);
    } finally {
      setSaving(false);
      setSaveStep("");
    }
  };

  // â”€â”€ Delete â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  const handleDelete = async () => {
    if (!deleteItem) return;
    setDeleting(true);
    try {
      // translations cascade via FK; audio_guides also cascade
      const { error } = await supabase
        .from("artifacts")
        .delete()
        .eq("id", deleteItem.id);
      if (error) throw error;

      setDeleteItem(null);
      const newTotal = total - 1;
      const safeP = Math.min(
        page,
        Math.max(1, Math.ceil(newTotal / PAGE_SIZE)),
      );
      if (safeP !== page) setPage(safeP);
      else await fetchData(page);
      toast.success("Artifact deleted.");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not delete artifact.";
      console.error("Artifact deletion failed:", error);
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  // â”€â”€ Audio playback â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  /** Stop whatever is currently playing and clean up. */
  const stopAudio = useCallback(() => {
    cancelAnimationFrame(audioRafRef.current);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    setPlayingKey(null);
    setPlayingMeta(null);
    setAudioIsPlaying(false);
    setAudioCurrentTime(0);
    setAudioDurationState(0);
    setAudioPlaybackRate(1);
  }, []);

  /** Tick the progress bar via rAF while playing. */
  const startProgressTick = useCallback((el: HTMLAudioElement) => {
    cancelAnimationFrame(audioRafRef.current);
    const tick = () => {
      if (!el.paused) {
        setAudioCurrentTime(el.currentTime);
        audioRafRef.current = requestAnimationFrame(tick);
      }
    };
    audioRafRef.current = requestAnimationFrame(tick);
  }, []);

  const playAudio = useCallback(
    (artifactId: string, lang: (typeof LANGUAGES)[number]) => {
      const key = `${artifactId}:${lang.code}`;

      // Clicking the same language chip again â†’ toggle pause/resume
      if (playingKey === key && audioRef.current) {
        if (audioRef.current.paused) {
          audioRef.current.play().catch(() => {});
          setAudioIsPlaying(true);
          startProgressTick(audioRef.current);
        } else {
          audioRef.current.pause();
          setAudioIsPlaying(false);
          cancelAnimationFrame(audioRafRef.current);
        }
        return;
      }

      // Stop any existing audio first
      stopAudio();

      const audioUrl = txMap[artifactId]?.[lang.code]?.audio_url;
      const artifactName =
        txMap[artifactId]?.en?.name ||
        items.find((i) => i.id === artifactId)?.name ||
        "Artifact";

      if (audioUrl) {
        const el = new Audio(audioUrl);
        audioRef.current = el;
        el.playbackRate = 1;

        el.addEventListener("loadedmetadata", () => {
          setAudioDurationState(el.duration);
        });

        el.addEventListener("play", () => {
          setAudioIsPlaying(true);
          startProgressTick(el);
        });

        el.addEventListener("pause", () => {
          setAudioIsPlaying(false);
          cancelAnimationFrame(audioRafRef.current);
          setAudioCurrentTime(el.currentTime);
        });

        el.addEventListener("ended", () => {
          stopAudio();
        });

        el.addEventListener("timeupdate", () => {
          setAudioCurrentTime(el.currentTime);
        });

        el.play().catch(() => {});

        setPlayingKey(key);
        setPlayingMeta({
          artifactName,
          langLabel: lang.label,
          langFlag: lang.flag,
        });
        setAudioPlaybackRate(1);
        return;
      }

      // Fallback: speech synthesis (no control panel for this)
      const desc = txMap[artifactId]?.[lang.code]?.description;
      if (desc && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(desc);
        u.lang = lang.mmLang;
        window.speechSynthesis.speak(u);
      }
    },
    [playingKey, txMap, items, stopAudio, startProgressTick],
  );

  // Click-outside â†’ stop audio
  useEffect(() => {
    if (!playingKey) return;
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        stopAudio();
      }
    };
    // small delay so the click that opens the panel doesn't immediately close it
    const id = setTimeout(
      () => document.addEventListener("mousedown", handler),
      200,
    );
    return () => {
      clearTimeout(id);
      document.removeEventListener("mousedown", handler);
    };
  }, [playingKey, stopAudio]);

  // Cleanup on unmount
  useEffect(
    () => () => {
      stopAudio();
    },
    [stopAudio],
  );

  const handlePlayerPlayPause = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, []);

  const handlePlayerSkipBack = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, el.currentTime - 15);
    setAudioCurrentTime(el.currentTime);
  }, []);

  const handlePlayerSkipForward = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = Math.min(el.duration || 0, el.currentTime + 15);
    setAudioCurrentTime(el.currentTime);
  }, []);

  const handlePlayerSeek = useCallback((t: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = t;
    setAudioCurrentTime(t);
  }, []);

  const handlePlayerRateChange = useCallback((r: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = r;
    setAudioPlaybackRate(r);
  }, []);

  const audioStatusIcon = (lang: string) => {
    const s = audioStatus[lang];
    if (s === "generating") return null;
    if (s === "success")
      return <Check className="ml-1 h-3 w-3 text-emerald-500" />;
    if (s === "error") return <X className="ml-1 h-3 w-3 text-red-500" />;
    return null;
  };

  const activeNameKey = `name_${activeLang}` as keyof AForm;
  const activeDescKey = `desc_${activeLang}` as keyof AForm;
  const saveButtonLabel = saving
    ? `${saveStep} ${saveProgress}%`
    : editingId
      ? "Update Artifact"
      : "Create Artifact";
  return (
    <div>
      <PageHeader
        eyebrow="Sacred Collection"
        title="Artifacts"
        description="Manage sacred vessels, vestments, books, and devotional objects."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => void openQrManager()}
              className="rounded-xl"
            >
              <QrCode className="mr-1.5 h-3.5 w-3.5" /> QR Codes
            </Button>
            <Button onClick={openCreate} className="rounded-xl">
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Artifact
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <Input
            value={query}
            onChange={(e) => {
              setPage(1);
              setQuery(e.target.value);
            }}
            placeholder="Filter by artifact name"
            className="h-9 w-full rounded-xl border-border bg-muted/40 text-sm sm:w-56"
          />
          <Select
            value={category}
            onValueChange={(value) => {
              setPage(1);
              setCategory(value);
            }}
          >
            <SelectTrigger className="h-9 w-full rounded-xl border-border bg-muted/40 text-xs sm:w-56">
              <SelectValue placeholder="Filter category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2">
            <Input
              type="date"
              aria-label="Added from"
              title="Added from"
              value={addedFrom}
              onChange={(e) => {
                setPage(1);
                setAddedFrom(e.target.value);
              }}
              className="h-9 w-36 rounded-xl border-border bg-muted/40 text-xs"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <Input
              type="date"
              aria-label="Added to"
              title="Added to"
              value={addedTo}
              onChange={(e) => {
                setPage(1);
                setAddedTo(e.target.value);
              }}
              className="h-9 w-36 rounded-xl border-border bg-muted/40 text-xs"
            />
          </div>
          <Select
            value={sortOrder}
            onValueChange={(value) => {
              setPage(1);
              setSortOrder(value as "newest" | "oldest");
            }}
          >
            <SelectTrigger className="h-9 w-36 rounded-xl border-border bg-muted/40 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="oldest">Oldest first</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <span className="text-xs text-muted-foreground">
          {total} {total === 1 ? "artifact" : "artifacts"}
        </span>
      </div>

      {listError && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive-foreground">
          {listError}
        </div>
      )}

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: PAGE_SIZE }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="rounded-2xl border-border bg-card">
          <EmptyState
            icon={<Boxes className="h-5 w-5" />}
            title={
              query || category !== "all" || addedFrom || addedTo
                ? "No matching artifacts"
                : "No artifacts yet"
            }
            description={
              query || category !== "all" || addedFrom || addedTo
                ? "Try adjusting your filters."
                : "Add your first artifact."
            }
            action={
              !query &&
              category === "all" &&
              !addedFrom &&
              !addedTo && (
                <Button
                  onClick={openCreate}
                  variant="outline"
                  className="rounded-xl"
                >
                  <Plus className="mr-1.5 h-3.5 w-3.5" /> Add artifact
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="divide-y divide-border rounded-xl border border-border bg-card">
          {filtered.map((a) => {
            const artTx = txMap[a.id] || {};
            const langsWithDesc = LANGUAGES.filter(
              (l) => artTx[l.code]?.description,
            );
            const langsWithAudio = LANGUAGES.filter(
              (l) => artTx[l.code]?.audio_url,
            );
            return (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="group flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                    {a.image_url ? (
                      <img
                        src={a.image_url}
                        alt={a.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <ImageIcon className="h-4 w-4 text-muted-foreground/40" />
                      </div>
                    )}
                    {a.qr_code && (
                      <img
                        src={a.qr_code}
                        alt="QR"
                        className="absolute bottom-0.5 right-0.5 h-5 w-5 rounded-sm border border-border bg-white p-0.5 opacity-0 transition group-hover:opacity-100"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-semibold text-foreground">
                        {a.name}
                      </h3>
                      <Badge
                        variant="outline"
                        className="rounded-full border-border bg-muted/40 text-[10px] text-muted-foreground"
                      >
                        {a.category}
                      </Badge>
                    </div>
                    {artTx.en?.description && (
                      <p className="mt-1 line-clamp-1 text-xs leading-relaxed text-muted-foreground">
                        {artTx.en.description}
                      </p>
                    )}

                    {langsWithDesc.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {langsWithDesc.map((l) => {
                          const key = `${a.id}:${l.code}`;
                          const isActive = playingKey === key;
                          return (
                            <button
                              key={l.code}
                              onClick={() => playAudio(a.id, l)}
                              title={`${l.label}${langsWithAudio.find((x) => x.code === l.code) ? " â€” audio available" : ""}`}
                              className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[10px] transition
                                ${
                                  isActive
                                    ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                    : "border-border bg-muted/40 text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                                }`}
                            >
                              {isActive ? (
                                audioIsPlaying ? (
                                  <Pause className="h-2.5 w-2.5" />
                                ) : (
                                  <Play className="h-2.5 w-2.5" />
                                )
                              ) : null}
                              {l.flag} {l.code.toUpperCase()}
                              {langsWithAudio.find((x) => x.code === l.code) &&
                                !isActive && (
                                  <Volume2 className="h-2.5 w-2.5 text-emerald-500" />
                                )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEdit(a)}
                    className="h-8 rounded-lg text-xs"
                  >
                    <Pencil className="mr-1 h-3 w-3" /> Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteItem(a)}
                    className="h-8 rounded-lg text-xs text-destructive hover:text-destructive"
                  >
                    <Trash2 className="mr-1 h-3 w-3" /> Delete
                  </Button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-xl"
          >
            <ChevronLeft className="mr-1 h-3.5 w-3.5" /> Previous
          </Button>
          <span className="text-xs text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-xl"
          >
            Next <ChevronRight className="ml-1 h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {/* â”€â”€ Create / Edit Modal â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <Modal
        open={showModal}
        onOpenChange={(o) => {
          if (!saving) setShowModal(o);
        }}
        title={editingId ? "Edit Artifact" : "New Artifact"}
        description={
          modalStep === 1
            ? "Add the artifact's identity, provenance, image, and 3D model."
            : modalStep === 2
              ? "Prepare translations and accessible audio narration."
              : "Review the visitor-facing record before publishing."
        }
        size="lg"
        footer={
          <div className="flex w-full items-center justify-between">
            {modalStep > 1 ? (
              <Button
                variant="ghost"
                onClick={() => setModalStep((step) => (step - 1) as 1 | 2 | 3)}
                disabled={saving}
                className="rounded-xl"
              >
                <ChevronLeft className="mr-1 h-3.5 w-3.5" /> Back
              </Button>
            ) : (
              <Button
                variant="ghost"
                onClick={() => !saving && setShowModal(false)}
                className="rounded-xl"
              >
                Cancel
              </Button>
            )}
            <div className="flex items-center gap-2">
              {modalStep < 3 ? (
                <Button
                  onClick={() =>
                    setModalStep((step) => (step + 1) as 1 | 2 | 3)
                  }
                  disabled={
                    modalStep === 1 ? !form.name.trim() : !form.desc_en.trim()
                  }
                  className="rounded-xl"
                >
                  Continue <ChevronRight className="ml-1 h-3.5 w-3.5" />
                </Button>
              ) : (
                <Button
                  onClick={handleSaveArtifact}
                  disabled={saving}
                  className="rounded-xl"
                >
                  {saveButtonLabel}
                </Button>
              )}
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          {saving && (
            <LoadingProgress
              label={saveStep || "Saving artifact..."}
              value={saveProgress}
            />
          )}
          <ArtifactFormProgress step={modalStep} />
          <AnimatePresence mode="wait">
            {modalStep === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                className="space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Name (English) *</Label>
                    <Input
                      value={form.name}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          name: e.target.value,
                          name_en: e.target.value,
                        }))
                      }
                      placeholder="e.g. Chalice of St. John"
                      className="h-10 rounded-xl bg-muted/40"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Category</Label>
                    <Select
                      value={form.category}
                      onValueChange={(v) =>
                        setForm((f) => ({ ...f, category: v }))
                      }
                    >
                      <SelectTrigger className="h-10 rounded-xl bg-muted/40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Upload 3D Model (.glb)</Label>
                  <input
                    type="file"
                    accept=".glb,model/gltf-binary"
                    onChange={handleModelChange}
                    className="block w-full text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-xs"
                  />
                  <p className="text-xs text-muted-foreground">
                    Upload a GLB file to add an interactive 3D preview.
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Upload Image</Label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="block w-full text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Image URL (optional)</Label>
                    <Input
                      type="url"
                      value={form.image_url}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, image_url: e.target.value }))
                      }
                      className="h-10 rounded-xl bg-muted/40"
                      placeholder="https://â€¦"
                    />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" /> Date Created
                    </Label>
                    <Input
                      type="date"
                      value={form.created_at}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, created_at: e.target.value }))
                      }
                      className="h-10 rounded-xl bg-muted/40"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Creator</Label>
                    <Input
                      value={form.creator}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, creator: e.target.value }))
                      }
                      placeholder="e.g. Unknown craftsman"
                      className="h-10 rounded-xl bg-muted/40"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    {t("artifacts.historicalSignificance")}
                  </Label>
                  <Textarea
                    rows={3}
                    value={form.historical_significance}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        historical_significance: e.target.value,
                      }))
                    }
                    placeholder={t(
                      "artifacts.historicalSignificancePlaceholder",
                    )}
                    className="rounded-xl bg-muted/40"
                  />
                </div>
                {(imagePreview || form.image_url) && (
                  <img
                    src={imagePreview || form.image_url}
                    alt="preview"
                    className="max-h-40 rounded-xl border border-border object-cover"
                  />
                )}
                {(modelPreview || form.model_url) && (
                  <div className="space-y-2">
                    <Label className="text-xs">3D Preview</Label>
                    <ModelViewerPreview
                      src={modelPreview || form.model_url}
                      alt={`${form.name || "Artifact"} 3D preview`}
                    />
                  </div>
                )}
              </motion.div>
            )}

            {modalStep === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                className="space-y-4"
              >
                {/* Action buttons */}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleTranslate}
                    disabled={translating || !form.desc_en.trim()}
                    className="rounded-xl text-xs"
                  >
                    {translating ? (
                      translateStep || "Translatingâ€¦"
                    ) : (
                      <>
                        <Globe className="mr-1.5 h-3.5 w-3.5" />
                        Auto-translate
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant={showVoiceControls ? "default" : "outline"}
                    size="sm"
                    onClick={() => setShowVoiceControls((v) => !v)}
                    className="rounded-xl text-xs"
                  >
                    <Mic className="mr-1.5 h-3.5 w-3.5" />
                    {showVoiceControls
                      ? "Hide Voice Settings"
                      : "Voice Settings"}
                  </Button>
                  {editingId && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleGenerateAllAudio}
                      disabled={generatingAll || audioSaving}
                      className="rounded-xl text-xs"
                    >
                      {generatingAll || audioSaving ? (
                        audioStep || "Generatingâ€¦"
                      ) : (
                        <>
                          <Volume2 className="mr-1.5 h-3.5 w-3.5" />
                          Generate All Audio
                        </>
                      )}
                    </Button>
                  )}
                </div>
                {(translating || translateProgress > 0) && (
                  <LoadingProgress
                    label={
                      translating
                        ? translateStep || "Translating..."
                        : "Translation complete"
                    }
                    value={translateProgress}
                  />
                )}
                {(audioSaving || generatingAll || audioProgress > 0) && (
                  <LoadingProgress
                    label={
                      generatingAll || audioSaving
                        ? audioStep || "Generating audio..."
                        : "Audio generation complete"
                    }
                    value={audioProgress}
                  />
                )}

                {/* Voice controls */}
                <AnimatePresence>
                  {showVoiceControls && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden rounded-xl border border-border bg-muted/40 p-4"
                    >
                      <p className="mb-3 text-xs font-semibold text-foreground">
                        Voice Settings â€”{" "}
                        {LANGUAGES.find((l) => l.code === activeLang)?.label}
                      </p>
                      <div className="space-y-3">
                        {availableVoices.length > 0 ? (
                          <div className="space-y-1.5">
                            <Label className="text-xs">Voice</Label>
                            <Select
                              value={selectedVoice}
                              onValueChange={setSelectedVoice}
                            >
                              <SelectTrigger className="h-9 rounded-xl bg-background text-xs">
                                <SelectValue placeholder="Select voiceâ€¦" />
                              </SelectTrigger>
                              <SelectContent>
                                {availableVoices.map((v) => (
                                  <SelectItem
                                    key={v.name}
                                    value={v.name}
                                    className="text-xs"
                                  >
                                    {v.description} ({v.gender}) â€” {v.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            Fish Audio S2.1 Pro uses its default voice for this
                            language.
                          </p>
                        )}
                        <div className="space-y-1.5">
                          <Label className="text-xs">
                            Speaking Speed: {speakingRate.toFixed(1)}Ã—
                          </Label>
                          <input
                            type="range"
                            min="0.5"
                            max="2.0"
                            step="0.1"
                            value={speakingRate}
                            onChange={(e) =>
                              setSpeakingRate(parseFloat(e.target.value))
                            }
                            className="w-full accent-foreground"
                          />
                          <div className="flex justify-between text-[10px] text-muted-foreground">
                            <span>Slower (0.5Ã—)</span>
                            <span>Normal (1.0Ã—)</span>
                            <span>Faster (2.0Ã—)</span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Language tabs */}
                <div className="flex flex-wrap gap-2">
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => setActiveLang(l.code as LangCode)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition
                        ${activeLang === l.code ? "border-foreground bg-foreground text-background" : "border-border bg-transparent text-foreground hover:border-foreground/40"}`}
                    >
                      {l.flag} {l.label}
                      {audioMap[l.code as LangCode] && (
                        <Volume2 className="ml-0.5 h-2.5 w-2.5 text-emerald-500" />
                      )}
                      {audioStatusIcon(l.code)}
                    </button>
                  ))}
                </div>

                {/* Translated name */}
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    Name ({LANGUAGES.find((l) => l.code === activeLang)?.label})
                  </Label>
                  <Input
                    value={(form[activeNameKey] as string) || ""}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        [activeNameKey]: e.target.value,
                      }))
                    }
                    placeholder={`Name in ${LANGUAGES.find((l) => l.code === activeLang)?.label}â€¦`}
                    className="h-10 rounded-xl bg-muted/40 text-sm"
                  />
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    Description (
                    {LANGUAGES.find((l) => l.code === activeLang)?.label})
                  </Label>
                  <Textarea
                    rows={7}
                    value={form[activeDescKey] as string}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        [activeDescKey]: e.target.value,
                      }))
                    }
                    placeholder={`Description in ${LANGUAGES.find((l) => l.code === activeLang)?.label}â€¦`}
                    className="rounded-xl bg-muted/40"
                  />
                </div>

                {/* Per-language audio */}
                {editingId && (
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleSaveAudio(activeLang)}
                      disabled={
                        audioSaving || !(form[activeDescKey] as string)?.trim()
                      }
                      className="rounded-xl text-xs"
                    >
                      {audioSaving &&
                      audioStep.includes(activeLang.toUpperCase()) ? (
                        audioStep
                      ) : (
                        <>
                          <UploadCloud className="mr-1.5 h-3.5 w-3.5" />
                          Generate & Save Audio (
                          {LANGUAGES.find((l) => l.code === activeLang)?.label})
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </motion.div>
            )}

            {modalStep === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                className="space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
                  <div className="space-y-4 rounded-2xl border border-border bg-muted/25 p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-background">
                        {imagePreview || form.image_url ? (
                          <img
                            src={imagePreview || form.image_url}
                            alt="Artifact preview"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ImageIcon
                            className="h-5 w-5 text-muted-foreground"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">
                          {form.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {form.category}
                          {form.creator ? ` Â· ${form.creator}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl border border-border bg-background p-3">
                        <p className="text-muted-foreground">Languages ready</p>
                        <p className="mt-1 text-lg font-semibold">
                          {
                            LANGUAGES.filter((language) =>
                              String(
                                form[`desc_${language.code}` as keyof AForm] ||
                                  "",
                              ).trim(),
                            ).length
                          }
                          <span className="text-xs font-normal text-muted-foreground">
                            /{LANGUAGES.length}
                          </span>
                        </p>
                      </div>
                      <div className="rounded-xl border border-border bg-background p-3">
                        <p className="text-muted-foreground">Audio tracks</p>
                        <p className="mt-1 text-lg font-semibold">
                          {Object.values(audioMap).filter(Boolean).length}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-800 dark:text-emerald-200">
                      <div className="flex items-center gap-2 font-semibold">
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Ready to publish
                      </div>
                      <p className="mt-1 leading-relaxed opacity-80">
                        The QR code and missing audio tracks are generated
                        during the save process.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-background p-4 text-center">
                    {reviewQrPreview ? (
                      <img
                        src={reviewQrPreview}
                        alt={`QR preview for ${form.name}`}
                        className="h-36 w-36 rounded-lg"
                      />
                    ) : (
                      <Skeleton className="h-36 w-36 rounded-lg" />
                    )}
                    <p className="mt-3 text-xs font-semibold">
                      Visitor QR preview
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                      The permanent code is finalized after saving.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {formError && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive-foreground">
              {formError}
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={qrManagerOpen}
        onOpenChange={setQrManagerOpen}
        title="Artifact QR codes"
        description="Select one, several, or all artifacts to download as a QR sheet or print."
        size="lg"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => void handleDownloadQrSheet()}
              disabled={qrLoading || qrExporting || selectedQrIds.size === 0}
              className="rounded-xl"
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Download HTML
            </Button>
            <Button
              onClick={() => void handlePrintQrSheet()}
              disabled={qrLoading || qrExporting || selectedQrIds.size === 0}
              className="rounded-xl"
            >
              <Printer className="mr-1.5 h-3.5 w-3.5" />
              Print
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {selectedQrIds.size} of {qrArtifacts.length} selected
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={qrLoading || qrArtifacts.length === 0}
                onClick={() =>
                  setSelectedQrIds(
                    new Set(qrArtifacts.map((artifact) => artifact.id)),
                  )
                }
                className="h-8 rounded-lg text-xs"
              >
                Select all
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={selectedQrIds.size === 0}
                onClick={() => setSelectedQrIds(new Set())}
                className="h-8 rounded-lg text-xs"
              >
                Clear
              </Button>
            </div>
          </div>

          {qrError && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive-foreground">
              {qrError}
            </div>
          )}

          <div className="max-h-[55vh] divide-y divide-border overflow-y-auto rounded-xl border border-border">
            {qrLoading ? (
              <div className="p-5 text-center text-sm text-muted-foreground">
                Loading artifacts…
              </div>
            ) : qrArtifacts.length === 0 ? (
              <div className="p-5 text-center text-sm text-muted-foreground">
                No artifacts available.
              </div>
            ) : (
              qrArtifacts.map((artifact) => (
                <label
                  key={artifact.id}
                  className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-muted/40"
                >
                  <input
                    type="checkbox"
                    checked={selectedQrIds.has(artifact.id)}
                    onChange={(event) =>
                      setSelectedQrIds((current) => {
                        const next = new Set(current);
                        if (event.target.checked) next.add(artifact.id);
                        else next.delete(artifact.id);
                        return next;
                      })
                    }
                    className="h-4 w-4 accent-foreground"
                  />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {artifact.name}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {artifact.created_at
                      ? new Date(artifact.created_at).toLocaleDateString()
                      : "Date unavailable"}
                  </span>
                </label>
              ))
            )}
          </div>
          {qrExporting && (
            <p className="text-xs text-muted-foreground">
              Preparing {selectedQrIds.size} QR code
              {selectedQrIds.size === 1 ? "" : "s"}…
            </p>
          )}
        </div>
      </Modal>

      <ConfirmModal
        open={!!deleteItem}
        onOpenChange={(o) => !o && setDeleteItem(null)}
        title="Delete Artifact"
        description={`Delete "${deleteItem?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
      />

      {/* â”€â”€ Floating Audio Control Panel â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <AnimatePresence>
        {playingKey && playingMeta && (
          <AudioControlPanel
            artifactName={playingMeta.artifactName}
            langLabel={playingMeta.langLabel}
            langFlag={playingMeta.langFlag}
            isPlaying={audioIsPlaying}
            currentTime={audioCurrentTime}
            duration={audioDurationState}
            playbackRate={audioPlaybackRate}
            onPlayPause={handlePlayerPlayPause}
            onSkipBack={handlePlayerSkipBack}
            onSkipForward={handlePlayerSkipForward}
            onSeek={handlePlayerSeek}
            onRateChange={handlePlayerRateChange}
            onClose={stopAudio}
            panelRef={panelRef}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
