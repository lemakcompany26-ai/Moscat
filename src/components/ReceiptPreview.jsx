
import React, { useEffect, useState } from "react";
import { createReceiptFiles } from "../utils/receiptShare";

export default function ReceiptPreview({ receipt, onClose }) {
  const [image, setImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState("");

  const receiptText = [
    "MOSCAT PAYMENT RECEIPT",
    `Service: ${receipt?.service || "—"}`,
    `Amount: ₦${Number(receipt?.amount || 0).toLocaleString("en-NG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`,
    `Status: ${receipt?.status || "Pending"}`,
    `Reference: ${receipt?.reference || "—"}`,
    `Transaction ID: ${receipt?.transactionId || receipt?.transaction_id || "—"}`,
    `Date: ${receipt?.date || "—"}`,
    "Thank you for using MOSCAT."
  ].join("\n");

  useEffect(() => {
    let active = true;
    let objectUrl = "";

    async function generate() {
      try {
        setLoading(true);
        setMessage("");

        const files = await createReceiptFiles(receipt || {});
        const generatedImage = files.find(
          file => file.type === "image/png"
        );

        if (!generatedImage?.size) {
          throw new Error("Receipt image could not be generated.");
        }

        objectUrl = URL.createObjectURL(generatedImage);

        if (active) {
          setImage(generatedImage);
          setPreviewUrl(objectUrl);
          setLoading(false);
        }
      } catch (error) {
        if (active) {
          setMessage(error?.message || "Unable to generate receipt.");
          setLoading(false);
        }
      }
    }

    generate();

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [receipt]);

  async function copyReceiptText() {
    try {
      await navigator.clipboard.writeText(receiptText);
      setMessage("Receipt details copied. You can paste and share them.");
    } catch {
      setMessage(
        "Sharing was cancelled. Please try again or check your browser's sharing permissions."
      );
    }
  }

  async function handleShare() {
    if (loading || sharing || !image) return;

    setSharing(true);
    setMessage("");

    try {
      if (typeof navigator.share !== "function") {
        await copyReceiptText();
        return;
      }

      let canShareImage = true;

      if (typeof navigator.canShare === "function") {
        canShareImage = navigator.canShare({ files: [image] });
      }

      if (canShareImage) {
        await navigator.share({
          title: "MOSCAT Payment Receipt",
          files: [image]
        });
      } else {
        // Text fallback when the browser cannot share image files.
        await navigator.share({
          title: "MOSCAT Payment Receipt",
          text: receiptText
        });
      }
    } catch (error) {
      if (error?.name === "AbortError") {
        await copyReceiptText();
      } else {
        await copyReceiptText();
      }
    } finally {
      setSharing(false);
    }
  }

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div
        style={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-label="MOSCAT receipt"
        onClick={event => event.stopPropagation()}
      >
        <div style={styles.header}>
          <div>
            <div style={styles.brand}>MOSCAT</div>
            <div style={styles.heading}>Transaction receipt</div>
            <div style={styles.subtitle}>
              Your branded receipt is ready to share.
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            style={styles.close}
          >
            ×
          </button>
        </div>

        <div style={styles.previewArea}>
          {loading ? (
            <div style={styles.loading}>
              <div style={styles.spinner} />
              <p>Preparing your receipt...</p>
            </div>
          ) : previewUrl ? (
            <img
              src={previewUrl}
              alt="MOSCAT branded receipt"
              style={styles.receiptImage}
            />
          ) : (
            <div style={styles.error}>
              {message || "Receipt image unavailable."}
            </div>
          )}
        </div>

        {message && (
          <div style={styles.notice} role="status">
            {message}
          </div>
        )}

        <button
          type="button"
          onClick={handleShare}
          disabled={loading || sharing || !image}
          style={{
            ...styles.shareButton,
            opacity: loading || sharing || !image ? 0.55 : 1
          }}
        >
          {sharing ? "Preparing share..." : "Share receipt"}
        </button>

        <div style={styles.footer}>
          MOSCAT · SECURE DIGITAL RECEIPT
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
    WebkitBackdropFilter: "blur(12px)",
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
  shareButton: {
    width: "100%",
    border: "none",
    borderRadius: 13,
    padding: 15,
    marginTop: 15,
    background: "linear-gradient(100deg, #a6ff69, #78e94c)",
    color: "#10140c",
    fontWeight: 900,
    fontSize: 14,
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
