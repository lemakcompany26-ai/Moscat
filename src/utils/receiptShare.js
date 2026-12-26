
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

  const gradient = ctx.createLinearGradient(0, 0, 1200, 1600);
  gradient.addColorStop(0, "#100a19");
  gradient.addColorStop(1, "#241438");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1200, 1600);

  // Main white receipt paper
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(75, 65, 1050, 1470, 38);
  ctx.fill();

  // Repeating transparent MOSCAT watermark
  ctx.save();

  ctx.beginPath();
  ctx.roundRect(75, 65, 1050, 1470, 38);
  ctx.clip();

  ctx.translate(600, 800);
  ctx.rotate(-Math.PI / 5);

  ctx.globalAlpha = 0.065;
  ctx.fillStyle = "#673c91";
  ctx.font = "bold 76px Arial";
  ctx.textAlign = "center";

  for (let y = -1800; y <= 1800; y += 250) {
    for (let x = -1500; x <= 1500; x += 520) {
      ctx.fillText("MOSCAT", x, y);
    }
  }

  ctx.restore();

  // Header
  ctx.fillStyle = "#190f29";
  ctx.beginPath();
  ctx.roundRect(75, 65, 1050, 340, 38);
  ctx.fill();

  ctx.fillStyle = "#c9a5ff";
  ctx.font = "bold 35px Arial";
  ctx.fillText("MOSCAT", 135, 155);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 55px Arial";
  ctx.fillText("PAYMENT RECEIPT", 135, 245);

  ctx.fillStyle = "#cbbbdc";
  ctx.font = "27px Arial";
  ctx.fillText("Official transaction record", 135, 310);

  // Transaction status
  const status = safeText(receipt.status).toUpperCase();

  const isSuccess = [
    "SUCCESS",
    "SUCCESSFUL",
    "COMPLETED",
    "PAID"
  ].includes(status);

  const isFailed = [
    "FAILED",
    "CANCELLED",
    "CANCELED",
    "REJECTED"
  ].includes(status);

  ctx.fillStyle = isSuccess
    ? "#e4f8ec"
    : isFailed
      ? "#ffe8ed"
      : "#fff4d9";

  ctx.beginPath();
  ctx.roundRect(135, 455, 930, 105, 22);
  ctx.fill();

  ctx.fillStyle = isSuccess
    ? "#16834a"
    : isFailed
      ? "#c52e4a"
      : "#94630a";

  ctx.font = "bold 34px Arial";
  ctx.fillText(status, 175, 520);

  // Amount
  ctx.fillStyle = "#74677f";
  ctx.font = "28px Arial";
  ctx.fillText("TRANSACTION AMOUNT", 135, 665);

  ctx.fillStyle = "#20132f";
  ctx.font = "bold 76px Arial";
  ctx.fillText(money(receipt.amount), 135, 765);

  // Divider
  ctx.strokeStyle = "#e9e3ef";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(135, 825);
  ctx.lineTo(1065, 825);
  ctx.stroke();

  // Transaction details
  const rows = [
    ["Service", safeText(receipt.service)],
    ["Reference", safeText(receipt.reference)],
    ["Date", safeText(receipt.date)],
    ["Status", status],
    ["Currency", "NGN"]
  ];

  let y = 925;

  rows.forEach(([label, value]) => {
    ctx.fillStyle = "#81758b";
    ctx.font = "27px Arial";
    ctx.fillText(label, 140, y);

    ctx.fillStyle = "#251934";
    ctx.font = "bold 29px Arial";

    let display = value;

    while (
      ctx.measureText(display).width > 600 &&
      display.length > 12
    ) {
      display = display.slice(0, -4) + "...";
    }

    ctx.textAlign = "right";
    ctx.fillText(display, 1060, y);
    ctx.textAlign = "left";

    y += 112;
  });

  // Footer
  ctx.strokeStyle = "#e9e3ef";
  ctx.beginPath();
  ctx.moveTo(135, 1450);
  ctx.lineTo(1065, 1450);
  ctx.stroke();

  ctx.fillStyle = "#786a83";
  ctx.font = "25px Arial";
  ctx.textAlign = "center";
  ctx.fillText("Thank you for using MOSCAT.", 600, 1500);

  ctx.textAlign = "left";

  return canvas;
};

const canvasBlob = (canvas, type, quality) =>
  new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error("Could not generate receipt file."));
    }, type, quality);
  });

const joinBytes = chunks => {
  const size = chunks.reduce(
    (total, chunk) => total + chunk.length,
    0
  );

  const output = new Uint8Array(size);
  let offset = 0;

  chunks.forEach(chunk => {
    output.set(chunk, offset);
    offset += chunk.length;
  });

  return output;
};

const makePdf = async jpegBlob => {
  const imageBytes = new Uint8Array(
    await jpegBlob.arrayBuffer()
  );

  const encoder = new TextEncoder();
  const objects = [];
  const offsets = [];
  let position = 0;

  const add = bytes => objects.push(bytes);
  const textBytes = value => encoder.encode(value);

  add(textBytes(
    "<< /Type /Catalog /Pages 2 0 R >>"
  ));

  add(textBytes(
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>"
  ));

  add(textBytes(
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] " +
    "/Resources << /XObject << /Receipt 4 0 R >> >> " +
    "/Contents 5 0 R >>"
  ));

  const imageHeader = textBytes(
    "<< /Type /XObject /Subtype /Image /Width 1200 /Height 1600 " +
    "/ColorSpace /DeviceRGB /BitsPerComponent 8 " +
    "/Filter /DCTDecode /Length " +
    imageBytes.length +
    " >>\nstream\n"
  );

  add(joinBytes([
    imageHeader,
    imageBytes,
    textBytes("\nendstream")
  ]));

  const content = textBytes(
    "q\n595 0 0 842 0 0 cm\n/Receipt Do\nQ\n"
  );

  add(joinBytes([
    textBytes(
      "<< /Length " +
      content.length +
      " >>\nstream\n"
    ),
    content,
    textBytes("endstream")
  ]));

  const chunks = [];
  const header = textBytes("%PDF-1.4\n%MOSCAT\n");

  chunks.push(header);
  position += header.length;

  objects.forEach((object, index) => {
    offsets.push(position);

    const start = textBytes(
      `${index + 1} 0 obj\n`
    );

    const end = textBytes("\nendobj\n");

    chunks.push(start, object, end);

    position +=
      start.length +
      object.length +
      end.length;
  });

  const xrefPosition = position;

  let xref = "xref\n0 6\n0000000000 65535 f \n";

  offsets.forEach(offset => {
    xref +=
      String(offset).padStart(10, "0") +
      " 00000 n \n";
  });

  const trailer =
    xref +
    "trailer\n<< /Size 6 /Root 1 0 R >>\n" +
    "startxref\n" +
    xrefPosition +
    "\n%%EOF";

  chunks.push(textBytes(trailer));

  return new Blob(chunks, {
    type: "application/pdf"
  });
};

export async function createReceiptFiles(receipt) {
  const canvas = makeCanvas(receipt);

  const png = await canvasBlob(
    canvas,
    "image/png"
  );

  const jpeg = await canvasBlob(
    canvas,
    "image/jpeg",
    0.95
  );

  const pdf = await makePdf(jpeg);

  const reference = safeText(receipt.reference)
    .replace(/[^a-z0-9-_]/gi, "-")
    .slice(0, 45);

  const filename = `MOSCAT-RECEIPT-${reference}`;

  return [
    new File(
      [png],
      `${filename}.png`,
      { type: "image/png" }
    ),

    new File(
      [pdf],
      `${filename}.pdf`,
      { type: "application/pdf" }
    )
  ];
}

export async function shareReceiptFiles(receipt) {
  // Generate the real branded PNG and PDF files.
  const files = await createReceiptFiles(receipt);

  const imageFile = files.find(file =>
    file.type === "image/png"
  );

  const pdfFile = files.find(file =>
    file.type === "application/pdf"
  );

  if (!imageFile || !pdfFile) {
    throw new Error("Receipt image or PDF could not be generated.");
  }

  // Share attachments only — never send raw receipt text.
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

  // Fallback: save both actual files for manual attachment.
  for (const file of [imageFile, pdfFile]) {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");

    link.href = url;
    link.download = file.name;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 3000);
  }

  alert(
    "Your branded MOSCAT receipt image and PDF have been saved. Attach either file when sharing."
  );
}

