import { useEffect, useRef, useState } from "react";

type Props = {
  src: string;
  alt: string;
};

export default function ModelViewerPreview({ src, alt }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let viewer: HTMLElement | null = null;
    setLoading(true);
    setLoadError(null);

    void import("@google/model-viewer")
      .then(() => {
        if (!active || !containerRef.current) return;
        viewer = document.createElement("model-viewer");
        viewer.addEventListener(
          "load",
          () => {
            if (active) setLoading(false);
          },
          { once: true },
        );
        viewer.addEventListener(
          "error",
          () => {
            if (!active) return;
            setLoading(false);
            setLoadError(
              "The GLB could not be loaded. Check that the file is valid and accessible.",
            );
          },
          { once: true },
        );
        viewer.setAttribute("alt", alt);
        viewer.setAttribute("camera-controls", "");
        viewer.setAttribute("auto-rotate", "");
        viewer.setAttribute("shadow-intensity", "1");
        viewer.style.width = "100%";
        viewer.style.height = "320px";
        viewer.setAttribute("src", src);
        containerRef.current.replaceChildren(viewer);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoading(false);
        setLoadError(
          error instanceof Error ? error.message : "Could not load 3D preview.",
        );
      });

    return () => {
      active = false;
      viewer?.remove();
    };
  }, [alt, src]);

  return (
    <div className="relative min-h-[320px] overflow-hidden rounded-xl border border-border bg-muted/25">
      <div ref={containerRef} />
      {loading && (
        <p className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
          Loading 3D preview…
        </p>
      )}
      {loadError && (
        <p
          role="alert"
          className="absolute inset-0 flex items-center justify-center p-4 text-sm text-destructive-foreground"
        >
          3D preview failed to load: {loadError}
        </p>
      )}
    </div>
  );
}
