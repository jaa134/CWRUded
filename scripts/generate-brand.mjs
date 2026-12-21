import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { CalendarDays, ChartNoAxesColumn, Headphones } from "@lucide/vue";
import { h } from "vue";
import { renderToString } from "vue/server-renderer";
import { capacity, level, rooms } from "../app/lib/occupancy.ts";
import { clock, longDays, today } from "../app/lib/time.ts";
import { place } from "../app/data/places.ts";

const mark = await readFile("public/mark.svg", "utf8");
const square = mark.replace('rx="24"', 'rx="0"');
const maskable = square.replace("<g ", '<g transform="translate(6 6) scale(.88)" ');

// Keep a whole pixel of blue between the miniature bars in a 16px tab.
const favicon = mark
  .replace(
    "<g ",
    `<style>@media (max-width:20px){.bars{display:none}.tiny{display:block}}</style>
  <path class="tiny" display="none" fill="#76f7e1" d="M37.5 50h12.5v12.5H37.5zM56.25 43.75h12.5V62.5h-12.5zM75 37.5h12.5v25H75z"/>
  <g `,
  )
  .replace('stroke="url(#levels)"', 'class="bars" stroke="url(#levels)"');

// An ICO directory contains one entry per PNG, followed by the PNGs themselves.
function bundle(images) {
  const directory = Buffer.alloc(6 + 16 * images.length);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(images.length, 4);
  let offset = directory.length;

  for (const [i, image] of images.entries()) {
    const entry = 6 + i * 16;
    directory[entry] = image.readUInt32BE(16);
    directory[entry + 1] = image.readUInt32BE(20);
    directory.writeUInt16LE(1, entry + 4);
    directory.writeUInt16LE(32, entry + 6);
    directory.writeUInt32LE(image.length, entry + 8);
    directory.writeUInt32LE(offset, entry + 12);
    offset += image.length;
  }

  return Buffer.concat([directory, ...images]);
}

async function icons(page) {
  async function render(svg, size, file) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<!doctype html><style>body{margin:0}body>svg{width:100%;display:block}</style>${svg}`);
    return page.screenshot({ path: "public/" + file, omitBackground: true });
  }

  await writeFile("public/favicon.svg", favicon);
  const tabs = [];

  for (const size of [16, 32, 48]) {
    tabs.push(await render(favicon, size, `favicon-${size}x${size}.png`));
  }

  await writeFile("public/favicon.ico", bundle(tabs));

  for (const size of [120, 152, 167, 180]) {
    await render(square, size, size === 180 ? "apple-touch-icon.png" : `apple-touch-icon-${size}.png`);
  }

  for (const size of [192, 512]) {
    await render(mark, size, `icon-${size}.png`);
    await render(maskable, size, `icon-maskable-${size}.png`);
  }

  // Use the same symbols for the operating system's shortcuts and the app.
  for (const [key, icon] of Object.entries({ quiet: Headphones, events: CalendarDays, trends: ChartNoAxesColumn })) {
    const glyph = await renderToString(h(icon, { size: 56, x: 22, y: 22, color: "white" }));
    await render(mark.replace(/<g [\s\S]*?<\/g>/, glyph), 96, `shortcut-${key}.png`);
  }
}

async function sharing(page) {
  const outfit = await readFile(
    "node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2",
    "base64",
  );

  const library = place("ksl");
  const hour = 11;
  const floors = rooms(library, today, hour);
  const template = await readFile("scripts/study-card.html", "utf8");

  const html = template
    .replace("{{font}}", outfit)
    .replace("{{mark}}", mark)
    .replace("{{library}}", library.name)
    .replace("{{time}}", longDays[today] + " · " + clock(hour, true))
    .replace(
      "{{floors}}",
      floors
        .map(
          (row) =>
            `<div class="row ${level(row.level)}"><span>${row.name}</span><i><b style="width:${row.level}%"></b></i><strong>${capacity(row.level)}</strong></div>`,
        )
        .join(""),
    );

  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);

  for (const [name, width, height] of [
    ["wide", 1200, 600],
    ["square", 1080, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    await page.screenshot({ path: `public/social-${name}.png` });
  }
}

const browser = await chromium.launch();

try {
  const page = await browser.newPage();
  await icons(page);
  await sharing(page);
} finally {
  await browser.close();
}
