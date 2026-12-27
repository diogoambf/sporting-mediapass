/** Added by claude.ai when the demo is opened there, where ordinary downloads are blocked. */
interface Host { use(name: "downloads"): Promise<{ save(file: { filename: string; data: Blob }): Promise<unknown> } | null> }
declare global { interface Window { claude?: Host } }

/** Resolves to false when the file could not be saved. */
export async function saveFile(filename: string, data: Blob): Promise<boolean> {
  if (window.claude) {
    try {
      const downloads = await window.claude.use("downloads");
      if (!downloads) return false;
      await downloads.save({ filename, data });
      return true;
    } catch { return false; } // the viewer said no, or the host refused
  }
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
