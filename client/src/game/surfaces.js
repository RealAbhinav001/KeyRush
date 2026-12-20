import { paint } from "./draw.js";

// Every picture in the world, drawn in code
export const asphalt = paint(512, 1024, (g, w, h) => {
  g.fillStyle = "#30343b";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = Math.random() < 0.5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.09)";
    g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5 + Math.random() * 5);
  }
  for (const x of [0.3, 0.36, 0.47, 0.53, 0.64, 0.7]) {
    const q = g.createLinearGradient((x - 0.03) * w, 0, (x + 0.03) * w, 0);
    q.addColorStop(0, "rgba(12,13,16,0)");
    q.addColorStop(0.5, "rgba(12,13,16,.42)");
    q.addColorStop(1, "rgba(12,13,16,0)");
    g.fillStyle = q;
    g.fillRect((x - 0.03) * w, 0, 0.06 * w, h);
  }
  for (const [x, y] of [
    [0, 0.25],
    [1, 0.75],
    [1, -0.25],
    [0, 1.25],
  ]) {
    const q = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, w * 0.75);
    q.addColorStop(0, "rgba(255,232,196,.3)");
    q.addColorStop(1, "rgba(255,236,205,0)");
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
  }
  g.fillStyle = "#aab1b8";
  g.fillRect(0.018 * w, 0, 0.014 * w, h);
  g.fillRect(0.968 * w, 0, 0.014 * w, h);
});

export const kerb = paint(8, 64, (g, w, h) => {
  g.fillStyle = "#b9babb";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#b31808";
  g.fillRect(0, 0, w, h / 2);
});

export const crowd = paint(1024, 256, (g, w, h) => {
  g.fillStyle = "#141a22";
  g.fillRect(0, 0, w, h);
  const c = [
    "#e9d2bd",
    "#c93a2a",
    "#2e67c9",
    "#e8edf0",
    "#d9a520",
    "#5f6f7f",
    "#8c5a44",
    "#2c8a63",
  ];
  for (let y = 10; y < h; y += 16)
    for (let x = 0; x < w; x += 10) {
      if (Math.random() < 0.16) continue;
      const X = x + Math.random() * 4,
        Y = y + Math.random() * 3;
      g.globalAlpha = 0.35 + Math.random() * 0.5;
      g.fillStyle = c[1 + ((Math.random() * 7) | 0)];
      g.beginPath();
      g.arc(X, Y + 7, 4.4, Math.PI, 0);
      g.fill();
      g.fillStyle = Math.random() < 0.6 ? "#d9b495" : "#7b4f3b";
      g.beginPath();
      g.arc(X, Y, 2.5, 0, 7);
      g.fill();
    }
  g.globalAlpha = 1;
});

export const safetyNet = paint(64, 64, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.strokeStyle = "rgba(200,215,225,.55)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(w, h);
  g.moveTo(w, 0);
  g.lineTo(0, h);
  g.stroke();
});
export const windows = paint(128, 256, (g, w, h) => {
  g.fillStyle = "#000";
  g.fillRect(0, 0, w, h);
  for (let y = 6; y < h; y += 14)
    for (let x = 6; x < w; x += 15)
      if (Math.random() < 0.42) {
        g.fillStyle = ["#ffd9a0", "#ffc27a", "#cfe4ff", "#fff1d6"][(Math.random() * 4) | 0];
        g.globalAlpha = 0.35 + Math.random() * 0.65;
        g.fillRect(x, y, 8, 7);
      }
});
export const checkers = paint(256, 64, (c, w, h) => {
  for (let x = 0; x < w; x += 16)
    for (let y = 0; y < h; y += 16) {
      c.fillStyle = (x / 16 + y / 16) % 2 ? "#111" : "#f4f4f4";
      c.fillRect(x, y, 16, 16);
    }
});

// the sponsor wall; the far side has to be drawn the other way round
export const sponsorWall = (d) =>
  paint(2048, 64, (g, w, h) => {
    g.fillStyle = "#f3f5f6";
    g.fillRect(0, 0, w, h);
    const c = ["#d8210f", "#12202e", "#ffc400"];
    for (let i = 0; i < 4; i++) {
      const x = (i * w) / 4;
      g.fillStyle = c[(i + (d > 0 ? 1 : 0)) % 3];
      g.fillRect(x, 0, w / 4 - 14, h);
      g.save();
      g.translate(x + w / 8, h / 2 + 2);
      g.scale(d > 0 ? -1 : 1, 1);
      g.fillStyle = (i + (d > 0 ? 1 : 0)) % 3 === 2 ? "#12202e" : "#fff";
      g.font = "800 46px Saira,Arial";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("KEYRUSH", 0, 0);
      g.restore();
    }
  });

export const gantrySign = (word) =>
  paint(1536, 96, (c, w, h) => {
    if (word === "FINISH") {
      for (let x = 0; x < w; x += 24)
        for (let y = 0; y < h; y += 24) {
          c.fillStyle = (x / 24 + y / 24) % 2 ? "#101318" : "#f4f6f8";
          c.fillRect(x, y, 24, 24);
        }
      c.fillStyle = "#d8210f";
      c.fillRect(w / 2 - 270, 0, 540, h);
    } else {
      c.fillStyle = "#d8210f";
      c.fillRect(0, 0, w, h);
    }
    c.fillStyle = "#fff";
    c.font = "800 78px Saira,Arial";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(word, w / 2, h / 2 + 5);
  });
