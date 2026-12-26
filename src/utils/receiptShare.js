
const money = value =>
  `₦${Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

const safeText = value =>
  String(value ?? "—").replace(/[\r\n]+/g, " ").trim() || "—";

const makeCanvas = receipt => {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1600;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create receipt image.");

  // Full MOSCAT branded background
  const bg = ctx.createLinearGradient(0, 0, 1200, 1600);
  bg.addColorStop(0, "#090510");
  bg.addColorStop(0.45, "#190d29");
  bg.addColorStop(1, "#32164b");

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 1600);

  // Violet background glow
  const glow = ctx.createRadialGradient(600, 500, 50, 600, 500, 850);
  glow.addColorStop(0, "rgba(139, 65, 210, 0.30)");
  glow.addColorStop(1, "rgba(10, 5, 18, 0)");

  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1200, 1600);

  // Repeated watermark across the whole receipt
  ctx.save();
  ctx.translate(600, 800);
  ctx.rotate(-Math.PI / 5);
  ctx.globalAlpha = 0.105;
  ctx.fillStyle = "#d7b4ff";
  ctx.font = "bold 78px Arial";
  ctx.textAlign = "center";

  for (let y = -2000; y <= 2000; y += 250) {
    for (let x = -1800; x <= 1800; x += 620) {
      ctx.fillText("MOSCAT", x, y);
    }
  }
  ctx.restore();

  // Main receipt panel
  ctx.fillStyle = "rgba(20, 12, 32, 0.94)";
  ctx.beginPath();
  ctx.roundRect(65, 55, 1070, 1490, 42);
  ctx.fill();

  ctx.strokeStyle = "rgba(190, 130, 255, 0.65)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(65, 55, 1070, 1490, 42);
  ctx.stroke();

  // Header panel
  const header = ctx.createLinearGradient(65, 55, 1135, 410);
  header.addColorStop(0, "#32154c");
  header.addColorStop(1, "#170d27");

  ctx.fillStyle = header;
  ctx.beginPath();
  ctx.roundRect(65, 55, 1070, 350, 42);
  ctx.fill();

  ctx.fillStyle = "#b98aff";
  ctx.font = "bold 42px Arial";
  ctx.fillText("MOSCAT", 130, 155);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 62px Arial";
  ctx.fillText("PAYMENT RECEIPT", 130, 255);

  ctx.fillStyle = "#d3c1e7";
  ctx.font = "28px Arial";
  ctx.fillText("Official transaction record", 130, 320);

  // Neon green header accent
  ctx.fillStyle = "#a6ff69";
  ctx.beginPath();
  ctx.roundRect(130, 355, 180, 8, 4);
  ctx.fill();

  // Status
  const status = safeText(receipt.status).toUpperCase();

  const isSuccess = [
    "SUCCESS", "SUCCESSFUL", "COMPLETED", "PAID"
  ].includes(status);

  const isFailed = [
    "FAILED", "CANCELLED", "CANCELED", "REJECTED"
  ].includes(status);

  const statusColor = isSuccess
    ? "#a6ff69"
    : isFailed
      ? "#ff758d"
      : "#ffd36b";

  const statusBg = isSuccess
    ? "rgba(166, 255, 105, 0.13)"
    : isFailed
      ? "rgba(255, 117, 141, 0.13)"
      : "rgba(255, 211, 107, 0.13)";

  ctx.fillStyle = statusBg;
  ctx.beginPath();
  ctx.roundRect(130, 455, 940, 105, 22);
  ctx.fill();

  ctx.strokeStyle = statusColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = statusColor;
  ctx.font = "bold 36px Arial";
  ctx.fillText(status, 170, 520);

  // Amount section
  ctx.fillStyle = "#c9b7dc";
  ctx.font = "28px Arial";
  ctx.fillText("TRANSACTION AMOUNT", 130, 675);

  ctx.fillStyle = "#a6ff69";
  ctx.font = "bold 82px Arial";
  ctx.fillText(money(receipt.amount), 130, 785);

  // Divider
  ctx.strokeStyle = "rgba(205, 177, 230, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(130, 845);
  ctx.lineTo(1070, 845);
  ctx.stroke();

  // Standard transaction details
  const rows = [
    ["Service", receipt.service],
    ["Reference", receipt.reference],
    ["Transaction ID", receipt.transactionId || receipt.transaction_id],
    ["Date", receipt.date],
    ["Status", status],
    ["Currency", receipt.currency || "NGN"]
  ];

  // Include optional transaction details supplied by the calling page
  if (receipt.customer) rows.push(["Customer", receipt.customer]);
  if (receipt.customerId || receipt.customer_id) {
    rows.push(["Customer ID", receipt.customerId || receipt.customer_id]);
  }
  if (receipt.phone) rows.push(["Phone", receipt.phone]);
  if (receipt.network) rows.push(["Network", receipt.network]);
  if (receipt.description) rows.push(["Description", receipt.description]);
  if (receipt.fee !== undefined) rows.push(["Fee", money(receipt.fee)]);
  if (receipt.walletBalance !== undefined) {
    rows.push(["Wallet Balance", money(receipt.walletBalance)]);
  }

  if (Array.isArray(receipt.details)) {
    receipt.details.forEach(item => {
      if (item && item.label) {
        rows.push([safeText(item.label), safeText(item.value)]);
      }
    });
  }

  let y = 930;

  rows.filter(([, value]) => value !== undefined && value !== null)
    .forEach(([label, rawValue]) => {
      const value = safeText(rawValue);

      ctx.fillStyle = "#bba9cf";
      ctx.font = "27px Arial";
      ctx.fillText(safeText(label), 140, y);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 28px Arial";

      let display = value;
      while (
        ctx.measureText(display).width > 590 &&
        display.length > 12
      ) {
        display = display.slice(0, -4) + "...";
      }

      ctx.textAlign = "right";
      ctx.fillText(display, 1060, y);
      ctx.textAlign = "left";

      y += 85;
    });

  // Footer separator
  const footerY = Math.min(y + 25, 1435);

  ctx.strokeStyle = "rgba(205, 177, 230, 0.35)";
  ctx.beginPath();
  ctx.moveTo(130, footerY);
  ctx.lineTo(1070, footerY);
  ctx.stroke();

  ctx.fillStyle = "#a6ff69";
  ctx.font = "bold 29px Arial";
  ctx.textAlign = "center";
  ctx.fillText("THANK YOU FOR USING MOSCAT", 600, footerY + 55);

  ctx.fillStyle = "#bba9cf";
  ctx.font = "23px Arial";
  ctx.fillText("Secure • Simple • Reliable", 600, footerY + 100);

  ctx.fillStyle = "rgba(205, 177, 230, 0.5)";
  ctx.font = "19px Arial";
  ctx.fillText("MOSCAT DIGITAL RECEIPT", 600, 1500);

  ctx.textAlign = "left";

  return canvas;
};

const canvasBlob = (canvas, type, quality) =>
  new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob && blob.size > 0) resolve(blob);
      else reject(new Error("Could not generate receipt file."));
    }, type, quality);
  });

const joinBytes = chunks => {
  const size = chunks.reduce((total, chunk) => total + chunk.length, 0);
  const output = new Uint8Array(size);
  let offset = 0;

  chunks.forEach(chunk => {
    output.set(chunk, offset);
    offset += chunk.length;
  });

  return output;
};

const makePdf = async jpegBlob => {
  const imageBytes = new Uint8Array(await jpegBlob.arrayBuffer());
  const encoder = new TextEncoder();
  const objects = [];
  const offsets = [];
  let position = 0;

  const add = bytes => objects.push(bytes);
  const textBytes = value => encoder.encode(value);

  add(textBytes("<< /Type /Catalog /Pages 2 0 R >>"));
  add(textBytes("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"));

  add(textBytes(
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] " +
    "/Resources << /XObject << /Receipt 4 0 R >> >> " +
    "/Contents 5 0 R >>"
  ));

  const imageHeader = textBytes(
    "<< /Type /XObject /Subtype /Image /Width 1200 /Height 1600 " +
    "/ColorSpace /DeviceRGB /BitsPerComponent 8 " +
    "/Filter /DCTDecode /Length " + imageBytes.length +
    " >>\nstream\n"
  );

  add(joinBytes([
    imageHeader,
    imageBytes,
    textBytes("\nendstream")
  ]));

  const content = textBytes("q\n595 0 0 842 0 0 cm\n/Receipt Do\nQ\n");

  add(joinBytes([
    textBytes("<< /Length " + content.length + " >>\nstream\n"),
    content,
    textBytes("endstream")
  ]));

  const chunks = [];
  const header = textBytes("%PDF-1.4\n%MOSCAT\n");

  chunks.push(header);
  position += header.length;

  objects.forEach((object, index) => {
    offsets.push(position);

    const start = textBytes(`${index + 1} 0 obj\n`);
    const end = textBytes("\nendobj\n");

    chunks.push(start, object, end);
    position += start.length + object.length + end.length;
  });

  const xrefPosition = position;
  let xref = "xref\n0 6\n0000000000 65535 f \n";

  offsets.forEach(offset => {
    xref += String(offset).padStart(10, "0") + " 00000 n \n";
  });

  chunks.push(textBytes(
    xref +
    "trailer\n<< /Size 6 /Root 1 0 R >>\n" +
    "startxref\n" + xrefPosition + "\n%%EOF"
  ));

  return new Blob(chunks, { type: "application/pdf" });
};

export async function createReceiptFiles(receipt = {}) {
  const canvas = makeCanvas(receipt);

  const png = await canvasBlob(canvas, "image/png");
  const jpeg = await canvasBlob(canvas, "image/jpeg", 0.95);
  const pdf = await makePdf(jpeg);

  const reference = safeText(receipt.reference)
    .replace(/[^a-z0-9-_]/gi, "-")
    .slice(0, 45);

  const filename = `MOSCAT-RECEIPT-${reference}`;

  const files = [
    new File([png], `${filename}.png`, { type: "image/png" }),
    new File([pdf], `${filename}.pdf`, { type: "application/pdf" })
  ];

  if (files.some(file => !file.size)) {
    throw new Error("The receipt image or PDF is empty.");
  }

  return files;
}

export async function shareReceiptFiles(receipt) {
  const files = await createReceiptFiles(receipt);

  const imageFile = files.find(file => file.type === "image/png");
  const pdfFile = files.find(file => file.type === "application/pdf");

  if (!imageFile || !pdfFile || !imageFile.size || !pdfFile.size) {
    throw new Error("Receipt image or PDF could not be generated.");
  }

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [imageFile, pdfFile] })
  ) {
    await navigator.share({
      title: "MOSCAT Payment Receipt",
      files: [imageFile, pdfFile]
    });
    return;
  }

  // Download both actual receipt files if file sharing is unavailable.
  for (const file of [imageFile, pdfFile]) {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");

    link.href = url;
    link.download = file.name;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  alert("Your branded MOSCAT receipt image and PDF have been saved.");
}
