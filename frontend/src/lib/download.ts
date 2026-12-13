/** Saves a blob as a file through a temporary link (works on desktop and mobile browsers). */
export function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    // Give the browser a moment to start the download before freeing the memory.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
