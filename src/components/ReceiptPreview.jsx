
import React, { useEffect, useState } from "react";
import { createReceiptFiles } from "../utils/receiptShare";

export default function ReceiptPreview({ receipt, onClose }) {
  const [files, setFiles] = useState([]);
  const [previewUrl, setPreviewUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let objectUrl = "";

    async function generate() {
      try {
        setLoading(true);
        setError("");

        const generated = await createReceiptFiles(receipt || {});
        const imageFile = generated.find(file => file.type === "image/png");
        const pdfFile = generated.find(file => file.type === "application/pdf");

        if (!imageFile?.size || !pdfFile?.size) {
          throw new Error("Receipt image or PDF could not be generated.");
        }

        objectUrl = URL.createObjectURL(imageFile);

        if (active) {
          setFiles([imageFile, pdfFile]);
          setPreviewUrl(objectUrl);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err?.message || "Unable to generate your receipt.");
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

  const downloadFile = file => {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");

    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const handleShare = async () => {
    if (loading || sharing || files.length < 2) return;

    const imageFile = files.find(file => file.type === "image/png");
    const pdfFile = files.find(file => file.type === "application/pdf");

    if (!imageFile?.size || !pdfFile?.size) {
      setError("Your receipt is not ready. Please try again.");
      return;
    }

    if (typeof navigator === "undefined" ||
        typeof navigator.share !== "function") {
      downloadFile(imageFile);
      setError(
        "This browser does not support direct file sharing. The receipt image has been downloaded."
      );
      return;
    }

    setSharing(true);
    setError("");

    try {
      // Some Android browsers reject sharing two different file types.
      // Include both only when the browser explicitly supports both.
      let filesToShare = [imageFile];

      if (typeof navigator.canShare === "function") {
        try {
          if (navigator.canShare({ files: [imageFile, pdfFile] })) {
            filesToShare = [imageFile, pdfFile];
          } else if (navigator.canShare({ files: [imageFile] })) {
            filesToShare = [imageFile];
          }
        } catch {
          filesToShare = [imageFile];
        }
      }

      // Call the native share sheet directly from the user's button tap.
      // Do not require the user to download the receipt first.
      await navigator.share({
        title: "MOSCAT Payment Receipt",
        files: filesToShare
      });
    } catch (err) {
      if (err?.name === "AbortError") {
        // The user closed the phone's share sheet. Do not download
        // anything automatically when sharing is cancelled.
      } else {
        setError(
          "Your browser could not open file sharing. Try the image download or use an updated Chrome browser."
        );
      }
    } finally {
      setSharing(false);
    }
  };

  const handleDownload = () => {
    if (!files.length) return;
    files.forEach(downloadFile);
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <div>
            <div style={styles.brand}>MOSCAT</div>
            <div style={styles.heading}>Receipt preview</div>
            <div style={styles.subtitle}>
              Review your branded transaction receipt before sharing.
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
              <p>Generating your branded receipt...</p>
            </div>
          ) : previewUrl ? (
            <img
              src={previewUrl}
              alt="MOSCAT branded payment receipt"
              style={styles.receiptImage}
            />
          ) : (
            <div style={styles.error}>
              <p>{error || "Receipt preview unavailable."}</p>
            </div>
          )}
        </div>

        {error && previewUrl && (
          <div style={styles.notice}>{error}</div>
        )}

        <div style={styles.fileInfo}>
          <span>PNG receipt image</span>
          <span>PDF receipt document</span>
        </div>

        <div style={styles.actions}>
          <button
            type="button"
            onClick={handleShare}
            disabled={loading || sharing || files.length < 2}
            style={{
              ...styles.shareButton,
              opacity: loading || sharing || files.length < 2 ? 0.55 : 1
            }}
          >
            {sharing ? "Opening share menu..." : "Share receipt"}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={loading || files.length < 2}
            style={{
              ...styles.downloadButton,
              opacity: loading || files.length < 2 ? 0.55 : 1
            }}
          >
            Download PNG + PDF
          </button>
        </div>

        <div style={styles.footer}>
          SECURE MOSCAT TRANSACTION RECEIPT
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
    background: "rgba(5, 3, 10, 0.88)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "14px",
    overflowY: "auto"
  },
  modal: {
    width: "100%",
    maxWidth: "510px",
    maxHeight: "94vh",
    overflowY: "auto",
    background: "linear-gradient(145deg, #160d22, #0b0711)",
    border: "1px solid rgba(169, 105, 231, 0.35)",
    borderRadius: "22px",
    padding: "18px",
    boxShadow: "0 25px 90px rgba(0,0,0,0.65)",
    color: "#fff"
  },
  header: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: "12px",
    marginBottom: "17px"
  },
  brand: {
    color: "#b98aff",
    fontSize: "13px",
    fontWeight: 900,
    letterSpacing: "3px",
    marginBottom: "7px"
  },
  heading: {
    fontSize: "21px",
    fontWeight: 800,
    color: "#fff"
  },
  subtitle: {
    fontSize: "12px",
    color: "#b6a7c7",
    marginTop: "5px"
  },
  close: {
    border: "1px solid rgba(255,255,255,0.15)",
    background: "#241633",
    color: "#fff",
    width: "38px",
    height: "38px",
    borderRadius: "12px",
    fontSize: "25px",
    cursor: "pointer",
    flexShrink: 0
  },
  previewArea: {
    background: "#090510",
    border: "1px solid rgba(174, 124, 224, 0.25)",
    borderRadius: "15px",
    minHeight: "260px",
    maxHeight: "55vh",
    overflowY: "auto",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "9px"
  },
  receiptImage: {
    display: "block",
    width: "100%",
    height: "auto",
    objectFit: "contain",
    borderRadius: "8px"
  },
  loading: {
    minHeight: "240px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    color: "#cbb6e4",
    fontSize: "13px",
    gap: "12px"
  },
  spinner: {
    width: "35px",
    height: "35px",
    border: "3px solid rgba(185,138,255,0.2)",
    borderTopColor: "#a6ff69",
    borderRadius: "50%",
    animation: "moscatReceiptSpin 0.8s linear infinite"
  },
  error: {
    padding: "20px",
    textAlign: "center",
    color: "#ff9aaa",
    fontSize: "13px"
  },
  notice: {
    marginTop: "12px",
    padding: "11px",
    borderRadius: "10px",
    background: "rgba(255, 211, 107, 0.1)",
    color: "#ffd36b",
    fontSize: "12px",
    lineHeight: 1.5
  },
  fileInfo: {
    display: "flex",
    justifyContent: "space-between",
    gap: "8px",
    flexWrap: "wrap",
    color: "#bda9d2",
    fontSize: "11px",
    margin: "14px 2px"
  },
  actions: {
    display: "flex",
    flexDirection: "column",
    gap: "10px"
  },
  shareButton: {
    width: "100%",
    border: "none",
    borderRadius: "13px",
    padding: "15px",
    background: "linear-gradient(100deg, #a6ff69, #78e94c)",
    color: "#10140c",
    fontWeight: 900,
    fontSize: "14px",
    cursor: "pointer"
  },
  downloadButton: {
    width: "100%",
    border: "1px solid rgba(185,138,255,0.45)",
    borderRadius: "13px",
    padding: "14px",
    background: "#241633",
    color: "#fff",
    fontWeight: 700,
    fontSize: "13px",
    cursor: "pointer"
  },
  footer: {
    textAlign: "center",
    color: "#79658d",
    fontSize: "9px",
    letterSpacing: "2px",
    marginTop: "17px"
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
