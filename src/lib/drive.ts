/** Looks inside a shared Google Drive folder, so nobody has to take "I've uploaded it" on trust. */

/** The folder's id, or null for other Google links such as a Google Form. */
export const folderId = (link: string) => link.match(/\/folders\/([\w-]{10,})/)?.[1] ?? link.match(/drive\.google\.com\/.*[?&]id=([\w-]{10,})/)?.[1] ?? null;

export const isGoogleLink = (link: string) => /^https:\/\/(drive\.google\.com|docs\.google\.com\/forms|forms\.gle)\/[^\s"<>]+$/.test(link) && link.length <= 400;

/** File names in a folder shared as "Anyone with the link". Throws when Google won't show them. */
export async function filesIn(id: string, key: string): Promise<string[]> {
  const names: string[] = [];
  let next = "";
  do {
    const query = new URLSearchParams({
      q: `'${id}' in parents and trashed = false`, key, pageSize: "1000", fields: "nextPageToken,files(name)",
      supportsAllDrives: "true", includeItemsFromAllDrives: "true", ...(next && { pageToken: next }),
    });
    const res = await fetch(`https://www.googleapis.com/drive/v3/files?${query}`, { cache: "no-store" });
    if (!res.ok) throw new Error("drive");
    const page = (await res.json()) as { files?: { name: string }[]; nextPageToken?: string };
    names.push(...(page.files ?? []).map((f) => f.name));
    next = page.nextPageToken ?? "";
  } while (next && names.length < 5000);
  return names;
}

/** The file carrying this register number, however it is spaced: "24cs001 poster.pdf", "24-CS-001.png". */
export const fileFor = (names: string[], registerNo: string) => {
  const want = registerNo.replace(/[^a-z0-9]/gi, "").toUpperCase();
  if (want.length < 3) return undefined;
  // Not followed by another digit, so 24CS1 is not found in 24CS10.
  const pattern = new RegExp(`(^|[^A-Z0-9])${want.split("").join("[^A-Z0-9]*")}(?![0-9])`);
  return names.find((n) => pattern.test(n.toUpperCase()));
};
