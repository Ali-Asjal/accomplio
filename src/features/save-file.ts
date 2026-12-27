/** Saves a file made in the browser, as a download. */
export function saveFile(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // The browser reads the address after this returns.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60_000);
}
