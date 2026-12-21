const API_BASE_URL =
  import.meta.env.VITE_AI_API_URL || "http://127.0.0.1:8000";

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.detail || "Terjadi kesalahan pada AI server."
    );
  }

  return result;
}

export const aiApi = {
  getHealth() {
    return request("/health");
  },

  getInfo() {
    return request("/");
  },

  processLatestWindow() {
    return request("/process-latest-window", {
      method: "POST",
    });
  },
};
