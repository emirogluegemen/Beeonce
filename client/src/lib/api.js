export async function request(path, { token, method = 'GET', body } = {}) {
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {})
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
  if (response.status === 204) return null;
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.error || `Request failed (${response.status})`);
  return json;
}


export async function uploadFile(path, { token, file }) {
  const response = await fetch(`/api${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/octet-stream',
      'X-File-Name': encodeURIComponent(file.name) },
    body: file
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.error || `Upload failed (${response.status})`);
  return json;
}
export async function readDocument(path, token) {
  const response = await fetch(`/api${path}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) {
    const json = await response.json().catch(() => ({}));
    throw new Error(json.error || `Download failed (${response.status})`);
  }
  return response.blob();
}
