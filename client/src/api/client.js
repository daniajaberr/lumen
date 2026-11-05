// Thin wrapper around fetch for talking to the Lumen API.
// credentials: "include" sends and receives the httpOnly JWT cookie.
const API_URL = import.meta.env.VITE_API_URL;

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json() : null;

  if (!res.ok) {
    throw new Error(data?.error || "Something went wrong");
  }

  return data;
}

export function get(path) {
  return request(path);
}

export function post(path, body) {
  return request(path, { method: "POST", body: JSON.stringify(body) });
}

export function put(path, body) {
  return request(path, { method: "PUT", body: JSON.stringify(body) });
}

export function del(path) {
  return request(path, { method: "DELETE" });
}

// Uploads use FormData, so we skip the default JSON Content-Type header —
// the browser sets "multipart/form-data; boundary=..." itself.
export async function postFormData(path, formData) {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });

  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json() : null;

  if (!res.ok) {
    throw new Error(data?.error || "Something went wrong");
  }

  return data;
}

// Returns the full URL for an authenticated photo file (used in <img src>).
export function photoUrl(entryId, photoId) {
  return `${API_URL}/entries/${entryId}/photos/${photoId}/file`;
}

// Downloads a PDF (or any file) response by streaming it through a
// temporary <a download> link, since fetch responses aren't automatically
// saved to disk the way a plain link navigation would be.
export async function downloadFile(path, filename) {
  const res = await fetch(`${API_URL}${path}`, { credentials: "include" });

  if (!res.ok) {
    const isJson = res.headers.get("content-type")?.includes("application/json");
    const data = isJson ? await res.json() : null;
    throw new Error(data?.error || "Download failed");
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
