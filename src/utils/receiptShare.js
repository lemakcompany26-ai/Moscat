
const money = value =>
  `₦${Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

const safeText = value =>
  String(value ?? "—").replace(/[\r\n]+/g, " ").trim() || "—";

function makeCanvas(receipt = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1800;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create receipt image.");

  // Full-screen MOSCAT branding background — no inner box.
  const bg = ctx.createLinearGradient(0, 0, 1200, 1800);
  bg.addColorStop(0, "#090510");
  bg.addColorStop(0.48, "#190d29");
  bg.addColorStop(1, "#32164b");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 1800);

  const glow = ctx.createRadialGradient(600, 650, 30, 600, 650, 950);
  glow.addColorStop(0, "rgba(157, 82, 225, 0.22)");
  glow.addColorStop(1, "rgba(10, 5, 18, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1200, 1800);

  // Repeated watermark across the entire background.
  ctx.save();
  ctx.translate(600, 900);
  ctx.rotate(-Math.PI / 5);
  ctx.globalAlpha = 0.095;
  ctx.fillStyle = "#e0c4ff";
  ctx.font = "bold 76px Arial";
  ctx.textAlign = "center";

  for (let y = -2200; y <= 2200; y += 260) {
    for (let x = -1800; x <= 1800; x += 650) {
      ctx.fillText("MOSCAT", x, y);
    }
  }
  ctx.restore();

  ctx.textAlign = "left";

  // Brand heading directly on the background.
  ctx.fillStyle = "#c49aff";
  ctx.font = "bold 54px Arial";
  ctx.fillText("MOSCAT", 100, 150);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 57px Arial";
  ctx.fillText("PAYMENT RECEIPT", 100, 255);

  ctx.fillStyle = "#c8b5dc";
  ctx.font = "28px Arial";
  ctx.fillText("OFFICIAL TRANSACTION RECORD", 100, 315);

  ctx.fillStyle = "#a6ff69";
  ctx.fillRect(100, 355, 170, 7);

  const status = safeText(receipt.status).toUpperCase();
  const successful = [
    "SUCCESS", "SUCCESSFUL", "COMPLETED", "PAID"
  ].includes(status);

  const failed = [
    "FAILED", "CANCELLED", "CANCELED", "REJECTED"
  ].includes(status);

  const statusColor = successful
    ? "#a6ff69"
    : failed
      ? "#ff758d"
      : "#ffd36b";

  ctx.fillStyle = statusColor;
  ctx.font = "bold 36px Arial";
  ctx.fillText(`STATUS: ${status}`, 100, 465);

  // Amount — prominent and directly on the background.
  ctx.fillStyle = "#c9b7dc";
  ctx.font = "bold 27px Arial";
  ctx.fillText("TRANSACTION AMOUNT", 100, 600);

  ctx.fillStyle = "#a6ff69";
  ctx.font = "bold 91px Arial";
  ctx.fillText(money(receipt.amount), 100, 720);

  ctx.strokeStyle = "rgba(220, 190, 255, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(100, 790);
  ctx.lineTo(1100, 790);
  ctx.stroke();

  const rows = [
    ["Service", receipt.service],
    ["Reference", receipt.reference],
    ["Transaction ID", receipt.transactionId || receipt.transaction_id],
    ["Date", receipt.date],
    ["Currency", receipt.currency || "NGN"],
    ["Customer", receipt.customer],
    ["Customer ID", receipt.customerId || receipt.customer_id],
    ["Phone", receipt.phone],
    ["Network", receipt.network],
    ["Description", receipt.description],
    ["Fee", receipt.fee !== undefined ? money(receipt.fee) : undefined],
    ["Wallet Balance", receipt.walletBalance !== undefined
      ? money(receipt.walletBalance)
      : undefined]
  ];

  if (Array.isArray(receipt.details)) {
    receipt.details.forEach(item => {
      if (item?.label) {
        rows.push([safeText(item.label), safeText(item.value)]);
      }
    });
  }

  const visibleRows = rows.filter(
    ([, value]) => value !== undefined && value !== null && value !== ""
  );

  let y = 895;
  const rowGap = visibleRows.length > 9 ? 67 : 82;

  visibleRows.forEach(([label, rawValue]) => {
    const value = safeText(rawValue);

    ctx.fillStyle = "#c3afd8";
    ctx.font = "27px Arial";
    ctx.textAlign = "left";
    ctx.fillText(safeText(label).toUpperCase(), 100, y);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 28px Arial";
    ctx.textAlign = "right";

    let display = value;
    while (
      ctx.measureText(display).width > 570 &&
      display.length > 12
    ) {
      display = display.slice(0, -4) + "...";
    }

    ctx.fillText(display, 1100, y);
    y += rowGap;
  });

  // Footer remains directly on the watermark background.
  const footerY = Math.min(Math.max(y + 90, 1450), 1630);

  ctx.strokeStyle = "rgba(220, 190, 255, 0.35)";
  ctx.beginPath();
  ctx.moveTo(100, footerY - 55);
  ctx.lineTo(1100, footerY - 55);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#a6ff69";
  ctx.font = "bold 34px Arial";
  ctx.fillText("THANK YOU FOR USING MOSCAT", 600, footerY + 20);

  ctx.fillStyle = "#c8b5dc";
  ctx.font = "25px Arial";
  ctx.fillText("Secure • Simple • Reliable", 600, footerY + 75);

  ctx.fillStyle = "rgba(225, 205, 245, 0.65)";
  ctx.font = "19px Arial";
  ctx.fillText("MOSCAT DIGITAL RECEIPT", 600, 1720);

  return canvas;
}

function canvasToPng(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (!blob || !blob.size) {
        reject(new Error("Could not generate receipt image."));
        return;
      }
      resolve(blob);
    }, "image/png");
  });
}

export async function createReceiptFiles(receipt = {}) {
  const canvas = makeCanvas(receipt);
  const png = await canvasToPng(canvas);

  const reference = safeText(receipt.reference)
    .replace(/[^a-z0-9-_]/gi, "-")
    .slice(0, 45);

  const image = new File(
    [png],
    `MOSCAT-RECEIPT-${reference}.png`,
    { type: "image/png" }
  );

  return [image];
}

export async function shareReceiptFiles(receipt = {}) {
  const [image] = await createReceiptFiles(receipt);

  if (!image?.size) {
    throw new Error("Receipt image could not be generated.");
  }

  if (typeof navigator !== "undefined" &&
      typeof navigator.share === "function") {
    if (
      typeof navigator.canShare !== "function" ||
      navigator.canShare({ files: [image] })
    ) {
      await navigator.share({
        title: "MOSCAT Payment Receipt",
        files: [image]
      });
      return;
    }
  }

  // Fallback only when direct image sharing is unavailable.
  const url = URL.createObjectURL(image);
  const link = document.createElement("a");
  link.href = url;
  link.download = image.name;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
