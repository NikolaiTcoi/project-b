let chime = null;
let memories = [];
let skyDots = [];
let editing = -1;

class Memory {
  constructor(i) {
    let a = -PI / 2 + i * TWO_PI / 5;
    this.name = "";
    this.startX = 570 + cos(a) * 80;
    this.startY = 210 + sin(a) * 80;
    this.endX = 150 + i * 40;
    this.endY = 210 - i * 18;
    this.x = this.startX;
    this.y = this.startY;
    this.restY = this.startY;
    this.state = "waiting";
    this.travel = 0;
    this.hovered = false;
    this.pitch = 0.8 + i * 0.1;
  }

  hitTest(mx, my) {
    return dist(mx, my, this.x, this.y) < 24;
  }

  launch() {
    if (this.state === "waiting") {
      let found = false;
      for (let tries = 0; tries < 300 && found === false; tries++) {
        let x = random(110, 350);
        let y = random(95, 240);
        found = dist(x, y, 230, 220) < 125;
        for (let i = 0; i < memories.length; i++) {
          let m = memories[i];
          if (m !== this && m.state !== "waiting" && dist(x, y, m.endX, m.endY) < 55) {
            found = false;
          }
        }
        if (found) {
          this.endX = x;
          this.endY = y;
        }
      }
      this.startY = this.y;
      this.state = "flying";
    }
  }

  update() {
    if (this.state === "waiting") {
      this.y = this.restY + sin(frameCount * 0.04 + this.startX * 0.05) * 4;
    } else if (this.state === "flying") {
      this.travel = min(this.travel + 0.01, 1);
      let p = arcPoint(this, this.travel);
      this.x = p.x;
      this.y = p.y;
      if (this.travel >= 1) {
        this.state = "star";
        if (chime !== null) {
          chime.rate(this.pitch);
          chime.play();
        }
      }
    }
  }

  display() {
    let glow = sin(frameCount * 0.05 + this.startX) * 0.5 + 0.5;
    noStroke();
    if (this.state === "waiting") {
      fill(255, 180, 100, 25 + glow * 25);
      circle(this.x, this.y, 40);
      fill(24, 20, 36, 230);
      circle(this.x, this.y, 22);
      fill(255, 196, 120);
      circle(this.x, this.y, 8);
      noFill();
      stroke(255, 196, 120, 150);
      strokeWeight(1);
      circle(this.x, this.y, 15);
    } else if (this.state === "flying") {
      for (let k = 6; k >= 1; k = k - 1) {
        let tt = this.travel - k * 0.018;
        if (tt > 0) {
          let p = arcPoint(this, tt);
          fill(255, 200, 130, 70 - k * 10);
          circle(p.x, p.y, 10 - k);
        }
      }
      fill(255, 200, 130, 60);
      circle(this.x, this.y, 26);
      fill(255, 236, 200);
      circle(this.x, this.y, 9);
    } else {
      fill(255, 200, 120, 18 + glow * 14);
      circle(this.x, this.y, 56);
      fill(255, 210, 140, 60);
      circle(this.x, this.y, 26);
      fill(255, 250, 235);
      circle(this.x, this.y, 8);
      let s = 9 + glow * 5;
      stroke(255, 245, 225, 160);
      strokeWeight(1);
      line(this.x - s, this.y, this.x + s, this.y);
      line(this.x, this.y - s, this.x, this.y + s);
    }
    if (this.hovered) {
      noFill();
      stroke(255);
      strokeWeight(1.5);
      circle(this.x, this.y, 34);
      let label = "send me to Shanghai";
      if (this.state === "flying") {
        label = "on its way";
      } else if (this.state === "star") {
        label = this.name;
        if (label === "") {
          label = "click to write a memory";
        }
      }
      drawTag(label, this.x, this.y - 32);
    }
  }
}

async function setup() {
  createCanvas(800, 500);
  for (let i = 0; i < 5; i++) {
    memories[i] = new Memory(i);
  }
  for (let i = 0; i < 90; i++) {
    skyDots[i] = { x: random(width), y: random(height), s: random(1, 2.2), p: random(TWO_PI) };
  }
  loadChime();
}

async function loadChime() {
  try {
    chime = await loadSound("chime.wav");
  } catch (err) {}
}

function draw() {
  textAlign(CENTER, CENTER);
  drawBackdrop();
  drawGuidePath();
  drawWindow(230, "Shanghai", hour(), 1);
  drawWindow(570, "Astana", (hour() - 3 + 24) % 24, -1);

  cursor(ARROW);
  let anyHovered = false;
  let allLanded = true;
  for (let i = 0; i < memories.length; i++) {
    let m = memories[i];
    let before = m.state;
    m.update();
    if (before === "flying" && m.state === "star" && editing === -1) {
      editing = i;
    }
    m.hovered = anyHovered === false && m.hitTest(mouseX, mouseY);
    if (m.hovered) {
      anyHovered = true;
      cursor(HAND);
    }
    if (m.state !== "star") {
      allLanded = false;
    }
  }
  drawConstellation(allLanded);
  for (let i = 0; i < memories.length; i++) {
    if (memories[i].hovered === false) {
      memories[i].display();
    }
  }
  for (let i = 0; i < memories.length; i++) {
    if (memories[i].hovered) {
      memories[i].display();
    }
  }

  noStroke();
  fill(210, 200, 225);
  textSize(13);
  text("two windows, three hours apart", 400, 16);
  if (editing !== -1) {
    drawEditor();
  } else {
    drawHints(allLanded);
  }
}

function arcPoint(m, t) {
  let arcX = lerp(m.startX, m.endX, t);
  let arcY = lerp(m.startY, m.endY, t) - sin(t * PI) * 130;
  let settle = constrain(map(t, 0.75, 1, 0, 1), 0, 1);
  settle = settle * settle * (3 - 2 * settle);
  return { x: lerp(arcX, m.endX, settle), y: lerp(arcY, m.endY, settle) };
}

function drawBackdrop() {
  strokeWeight(2);
  for (let y = 0; y < height; y = y + 2) {
    let amt = y / height;
    stroke(lerp(8, 30, amt), lerp(10, 22, amt), lerp(26, 50, amt));
    line(0, y, width, y);
  }
  for (let i = 0; i < skyDots.length; i++) {
    let d = skyDots[i];
    stroke(255, 60 + sin(frameCount * 0.03 + d.p) * 50);
    strokeWeight(d.s);
    point(d.x, d.y);
  }
}

function drawGuidePath() {
  strokeWeight(2);
  for (let k = 0; k < 40; k++) {
    let t = (k / 40 + frameCount * 0.002) % 1;
    stroke(255, 200, 140, 30 + sin(t * PI) * 50);
    point(lerp(570, 230, t), 220 - sin(t * PI) * 130);
  }
}

function drawWindow(cx, label, h, side) {
  let t = h + minute() / 60;
  let light = constrain(map(cos((t - 13) / 24 * TWO_PI), -0.2, 0.6, 0, 1), 0, 1);
  let dusk = constrain(1 - (light - 0.4) * (light - 0.4) * 16, 0, 1);
  let night = t < 6 || t >= 19;

  strokeWeight(2);
  for (let a = 0; a <= PI; a = a + 0.01) {
    let y = -150 * cos(a);
    let half = 150 * sin(a);
    let amt = (y + 150) / 300;
    let r = lerp(lerp(10, 70, light), lerp(46, 200, light), amt);
    let g = lerp(lerp(14, 135, light), lerp(40, 225, light), amt);
    let b = lerp(lerp(40, 215, light), lerp(96, 245, light), amt);
    stroke(lerp(r, 250, dusk * amt * 0.8), lerp(g, 150, dusk * amt * 0.6), lerp(b, 110, dusk * amt * 0.6));
    line(cx - half, 220 + y, cx + half, 220 + y);
  }

  noStroke();
  if (night) {
    let nt = t;
    if (nt < 6) {
      nt = nt + 24;
    }
    let ang = map(nt, 19, 30, PI, 0);
    fill(240, 236, 220, 25);
    circle(cx + cos(ang) * 95, 260 - sin(ang) * 110, 30);
    fill(225, 225, 235);
    circle(cx + cos(ang) * 95, 260 - sin(ang) * 110, 14);
    for (let i = 0; i < 16; i++) {
      stroke(255, 120 + sin(frameCount * 0.05 + i) * 90);
      strokeWeight(1.6);
      point(cx + (((i * 53) % 160) - 80) * side, 195 - ((i * 37) % 90));
    }
  } else {
    let ang = map(t, 6, 19, PI, 0);
    fill(255, 230, 160, 60);
    circle(cx + cos(ang) * 95, 260 - sin(ang) * 110, 54);
    fill(255, lerp(236, 160, dusk), lerp(190, 110, dusk));
    circle(cx + cos(ang) * 95, 260 - sin(ang) * 110, 26);
  }

  let shade = lerp(16, 70, light);
  strokeWeight(2);
  for (let a = 0.01; a < PI; a = a + 0.012) {
    let dx = 150 * cos(a);
    let bottom = 150 * sin(a);
    let top = 150 - skyline(dx, side);
    if (top < bottom) {
      stroke(shade * 0.8, shade * 0.8, shade * 1.2);
      line(cx + dx, 220 + top, cx + dx, 220 + bottom);
      if (night && sin(dx * 3.1 + side) > 0.6) {
        stroke(255, 210, 140, 170);
        for (let wy = top + 6; wy < bottom - 4; wy = wy + 8) {
          if (sin(dx * 1.7 + wy * 0.9) > 0.2) {
            point(cx + dx, 220 + wy);
          }
        }
      }
    }
  }
  if (side === -1) {
    noStroke();
    fill(230, 186, 90);
    circle(cx, 254, 16);
  }

  noFill();
  stroke(52, 40, 46);
  strokeWeight(12);
  circle(cx, 220, 306);
  strokeWeight(4);
  line(cx, 72, cx, 368);
  line(cx - 148, 220, cx + 148, 220);
  stroke(255, 220, 180, 50);
  strokeWeight(1);
  circle(cx, 220, 294);
  circle(cx, 220, 318);

  noStroke();
  fill(240, 232, 220);
  textSize(18);
  text(label, cx, 396);
  fill(160, 155, 185);
  textSize(13);
  text(nf(h, 2) + ":" + nf(minute(), 2), cx, 417);
}

function skyline(dx, side) {
  if (side === 1) {
    let h = 36 + (sin(floor((dx + 150) / 16) * 12.9) * 0.5 + 0.5) * 50;
    if (dx > 18 && dx < 30) {
      h = 150;
    }
    if (dx > 22 && dx < 26) {
      h = 172;
    }
    return h;
  }
  let h = 22 + (sin(floor((dx + 150) / 22) * 7.3) * 0.5 + 0.5) * 30;
  if (dx > -4 && dx < 4) {
    h = 110;
  }
  return h;
}

function drawTag(label, x, y) {
  let w = label.length * 6.4 + 20;
  noStroke();
  fill(12, 12, 24, 215);
  rect(x - w / 2, y - 11, w, 22, 11);
  fill(255);
  textSize(12);
  text(label, x, y);
}

function drawConstellation(allLanded) {
  let joined = [];
  let started = false;
  for (let i = 0; i < memories.length; i++) {
    joined[i] = false;
    if (memories[i].state === "star" && started === false) {
      joined[i] = true;
      started = true;
    }
  }
  stroke(255, 228, 190, 110);
  strokeWeight(1);
  for (let link = 0; link < memories.length; link++) {
    let bestA = -1;
    let bestB = -1;
    let bestD = 100000;
    for (let a = 0; a < memories.length; a++) {
      for (let b = 0; b < memories.length; b++) {
        if (joined[a] && joined[b] === false && memories[b].state === "star") {
          let d = dist(memories[a].x, memories[a].y, memories[b].x, memories[b].y);
          if (d < bestD) {
            bestD = d;
            bestA = a;
            bestB = b;
          }
        }
      }
    }
    if (bestB !== -1) {
      joined[bestB] = true;
      line(memories[bestA].x, memories[bestA].y, memories[bestB].x, memories[bestB].y);
    }
  }
  if (allLanded && editing === -1) {
    noStroke();
    fill(255, 220, 170);
    textSize(15);
    text("a constellation of home", 230, 452);
  }
}

function drawEditor() {
  let m = memories[editing];
  noFill();
  stroke(255, 225, 170, 120 + sin(frameCount * 0.1) * 80);
  strokeWeight(1.5);
  circle(m.x, m.y, 30);

  fill(14, 12, 28, 235);
  stroke(255, 210, 150, 90);
  strokeWeight(1);
  rect(210, 434, 380, 50, 12);
  noStroke();
  fill(190, 182, 205);
  textSize(11);
  text("write the memory this star keeps, then press enter", 400, 447);
  let shown = m.name + " ";
  if (frameCount % 60 < 30) {
    shown = m.name + "|";
  }
  fill(255, 236, 200);
  textSize(16);
  text(shown, 400, 468);
}

function drawHints(allLanded) {
  noStroke();
  fill(150, 145, 175);
  textSize(12);
  if (allLanded) {
    text("hover a star to read it, press r to begin again", 400, 484);
  } else {
    text("click a light in Astana to send it to Shanghai", 400, 484);
  }
}

function mousePressed() {
  for (let i = 0; i < memories.length; i++) {
    if (memories[i].hitTest(mouseX, mouseY)) {
      if (memories[i].state === "waiting") {
        memories[i].launch();
      } else if (memories[i].state === "star") {
        editing = i;
      }
    }
  }
}

function keyPressed() {
  if (editing !== -1) {
    let m = memories[editing];
    if (key === "Enter" || key === "Escape") {
      editing = -1;
    } else if (key === "Backspace") {
      let shorter = "";
      for (let i = 0; i < m.name.length - 1; i++) {
        shorter = shorter + m.name[i];
      }
      m.name = shorter;
    } else if (key.length === 1 && m.name.length < 32) {
      m.name = m.name + key;
    }
  } else if (key === "r" || key === "R") {
    for (let i = 0; i < memories.length; i++) {
      memories[i] = new Memory(i);
    }
  }
}
