const WIDTH = 240, HEIGHT = 320;
/** Crops the middle of a picture to pass proportions and shrinks it, so it fits in browser storage. Rejects if it isn't a picture. */
export async function toPortrait(file: Blob): Promise<string> {
  const picture = await createImageBitmap(file);
  const scale = Math.max(WIDTH / picture.width, HEIGHT / picture.height);
  const w = picture.width * scale, h = picture.height * scale;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH; canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, WIDTH, HEIGHT); // see-through pictures would turn black in a JPEG
  ctx.drawImage(picture, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);
  picture.close();
  return canvas.toDataURL("image/jpeg", 0.8);
}
