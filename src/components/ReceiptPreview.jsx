
import React, { useEffect, useState } from "react";
import { createReceiptFiles } from "../utils/receiptShare";

export default function ReceiptPreview({ receipt, onClose }) {
  const [image, setImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let url = "";

    async function generate() {
      try {
        setLoading(true);
        setError("");

        const files = await createReceiptFiles(receipt || {});
        const generatedImage = files[0];

        if (!generatedImage?.size) {
          throw new Error("Receipt image could not be generated.");
        }

        url = URL.createObjectURL(generatedImage);

        if (active) {
          setImage(generatedImage);
          setPreviewUrl(url);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err?.message || "Unable to generate receipt.");
          setLoading(false);
        }
      }
    }

    generate();

    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [receipt]);

  const handleShare = async () => {
    if (!image || sharing || loading) return;

    if (typeof navigator === "undefined" ||
        typeof navigator.share !== "function") {
      setError("Direct image sharing is not supported by this browser.");
      return;
    }

    setSharing(true);
    setError("");

    try {
      if (
        typeof navigator.canShare === "function" &&
        !navigator.canShare({ files: [image] })
      ) {
        throw new Error("This browser cannot share receipt images directly.");
      }

      await navigator.share({
        title: "MOSCAT Payment Receipt",
        files: [image]
      });
    } catch (err) {
      if (err?.name !== "AbortError") {
        setError(
          err?.message || "Unable to share receipt image. Please try again."
        );
      }
    } finally {
      setSharing(false);
    }
  };

  const handleDownload = () => {
    if (!image) return;

    const url = URL.createObjectURL(image);
    const link = document.createElement("a");

    link.href = url;
    link.download = image.name;
    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <div>
            <div style={styles.brand}>MOSCAT</div>
            <div style={styles.heading}>Receipt preview</div>
            <div style={styles.subtitle}>
              Your branded receipt image is ready.
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt preview"
            style={styles.close}
          >
            ×
          </button>
        </div>

        <div style={styles.previewArea}>
          {loading ? (
            <div style={styles.loading}>
              <div style={styles.spinner} />
              <p>Generating your receipt image...</p>
            </div>
          ) : previewUrl ? (
            <img
              src={previewUrl}
              alt="MOSCAT branded receipt image"
              style={styles.receiptImage}
            />
          ) : (
            <div style={styles.error}>{error}</div>
          )}
        </div>

        {error && previewUrl && (
          <div style={styles.notice}>{error}</div>
        )}

        <div style={styles.actions}>
          <button
            type="button"
            onClick={handleShare}
            disabled={loading || sharing || !image}
            style={{
              ...styles.shareButton,
              opacity: loading || sharing || !image ? 0.55 : 1
            }}
          >
            {sharing ? "Opening share menu..." : "Share receipt image"}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={loading || !image}
            style={{
              ...styles.downloadButton,
              opacity: loading || !image ? 0.55 : 1
            }}
          >
            Download receipt image
          </button>
        </div>

        <div style={styles.footer}>
          ONE MOSCAT BRANDED PNG IMAGE
        </div>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: "fixed",
    inset: 0,
    zIndex: 99999,
    background: "rgba(5, 3, 10, 0.9)",
    backdropFilter: "blur(12px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
    overflowY: "auto"
  },
  modal: {
    width: "100%",
    maxWidth: 510,
    maxHeight: "94vh",
    overflowY: "auto",
    background: "linear-gradient(145deg, #160d22, #0b0711)",
    border: "1px solid rgba(169, 105, 231, 0.35)",
    borderRadius: 22,
    padding: 18,
    boxShadow: "0 25px 90px rgba(0,0,0,0.65)",
    color: "#fff"
  },
  header: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 17
  },
  brand: {
    color: "#b98aff",
    fontSize: 13,
    fontWeight: 900,
    letterSpacing: 3,
    marginBottom: 7
  },
  heading: {
    fontSize: 21,
    fontWeight: 800
  },
  subtitle: {
    fontSize: 12,
    color: "#b6a7c7",
    marginTop: 5
  },
  close: {
    border: "1px solid rgba(255,255,255,0.15)",
    background: "#241633",
    color: "#fff",
    width: 38,
    height: 38,
    borderRadius: 12,
    fontSize: 25,
    cursor: "pointer"
  },
  previewArea: {
    background: "#090510",
    border: "1px solid rgba(174, 124, 224, 0.25)",
    borderRadius: 15,
    minHeight: 260,
    maxHeight: "55vh",
    overflowY: "auto",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 9
  },
  receiptImage: {
    display: "block",
    width: "100%",
    height: "auto",
    objectFit: "contain",
    borderRadius: 8
  },
  loading: {
    minHeight: 240,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    color: "#cbb6e4",
    fontSize: 13,
    gap: 12
  },
  spinner: {
    width: 35,
    height: 35,
    border: "3px solid rgba(185,138,255,0.2)",
    borderTopColor: "#a6ff69",
    borderRadius: "50%",
    animation: "moscatReceiptSpin 0.8s linear infinite"
  },
  error: {
    padding: 20,
    textAlign: "center",
    color: "#ff9aaa",
    fontSize: 13
  },
  notice: {
    marginTop: 12,
    padding: 11,
    borderRadius: 10,
    background: "rgba(255, 211, 107, 0.1)",
    color: "#ffd36b",
    fontSize: 12,
    lineHeight: 1.5
  },
  actions: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
    marginTop: 15
  },
  shareButton: {
    width: "100%",
    border: "none",
    borderRadius: 13,
    padding: 15,
    background: "linear-gradient(100deg, #a6ff69, #78e94c)",
    color: "#10140c",
    fontWeight: 900,
    fontSize: 14,
    cursor: "pointer"
  },
  downloadButton: {
    width: "100%",
    border: "1px solid rgba(185,138,255,0.45)",
    borderRadius: 13,
    padding: 14,
    background: "#241633",
    color: "#fff",
    fontWeight: 700,
    fontSize: 13,
    cursor: "pointer"
  },
  footer: {
    textAlign: "center",
    color: "#79658d",
    fontSize: 9,
    letterSpacing: 2,
    marginTop: 17
  }
};

if (
  typeof document !== "undefined" &&
  !document.getElementById("moscat-receipt-animation")
) {
  const style = document.createElement("style");
  style.id = "moscat-receipt-animation";
  style.textContent = `
    @keyframes moscatReceiptSpin {
      to { transform: rotate(360deg); }
    }
  `;
  document.head.appendChild(style);
}
