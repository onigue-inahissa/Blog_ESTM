import http from "node:http";

const host = "127.0.0.1";
const port = 3101;

const member = {
  id: 9001,
  email: "membre@fictif.local",
  display_name: "Membre Fictif",
  role: "member",
};

const categories = [{
  id: 1,
  code: "ACTUALITES",
  name: "Actualités ESTM",
  color_hex: "#1f5a99",
  sort_order: 1,
}];

const mediaPolicy = {
  status: "not_implemented",
  image_input_formats: ["image/jpeg", "image/png", "image/webp"],
  image_output_format: "image/webp",
  image_max_bytes: 10485760,
  image_max_pixels: 24000000,
  video_input_formats: ["video/mp4", "video/webm", "video/quicktime"],
  video_output_format: "video/webm",
  video_source_max_seconds: 60,
  video_final_clip_seconds: 30,
  video_max_bytes: 104857600,
  processing_states: ["pending", "ready", "failed"],
  documented_errors: [413, 415, 422, 429],
};

const topics = [{
  id: 20,
  title: "Journal de l’ESTM",
  body: "Découvrez les actualités du campus et les projets de la communauté ESTM.",
  category: categories[0],
  author: { id: 44, username: "account-test", display_name: "Auteur public" },
  created_at: "2026-12-26T15:00:01Z",
  updated_at: "2026-12-26T15:00:01Z",
}, {
  id: 21,
  title: "Vie étudiante",
  body: "Retrouvez les événements et initiatives proposées aux étudiants.",
  category: categories[0],
  author: { id: 45, username: "member-test", display_name: "Membre fictif" },
  created_at: "2026-12-27T15:00:01Z",
  updated_at: "2026-12-27T15:00:01Z",
}];

const commentsByTopic = {
  20: [{
    id: 28,
    topic_id: 20,
    parent_id: null,
    body: "Bienvenue sur le blog.",
    author: { id: 51, username: "comment-test", display_name: "Commentatrice fictive" },
    created_at: "2026-12-26T20:50:23Z",
  }],
  21: [],
};

function json(response, status, body) {
  response.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(body));
}

const server = http.createServer((request, response) => {
  if (request.method !== "GET") {
    json(response, 405, { error: { code: "method-not-allowed", message: "Méthode non autorisée." } });
    return;
  }

  if (request.url === "/api/v1/auth/me") {
    const authorization = request.headers.authorization;
    if (authorization === "Bearer session-fictive-lot06") {
      json(response, 200, member);
    } else {
      json(response, 401, { error: { code: "unauthorized", message: "Accès refusé." } });
    }
    return;
  }

  if (request.url === "/api/v1/categories") {
    json(response, 200, categories);
    return;
  }

  if (request.url === "/api/v1/topics") {
    json(response, 200, { items: topics, offset: 0, limit: 20 });
    return;
  }

  const topicMatch = request.url?.match(/^\/api\/v1\/topics\/(\d+)$/);
  if (topicMatch) {
    const topic = topics.find((candidate) => String(candidate.id) === topicMatch[1]);
    if (!topic) {
      json(response, 404, { error: { code: "not-found", message: "Sujet introuvable." } });
    } else {
      json(response, 200, topic);
    }
    return;
  }

  const commentsMatch = request.url?.match(/^\/api\/v1\/topics\/(\d+)\/comments$/);
  if (commentsMatch) {
    json(response, 200, commentsByTopic[Number(commentsMatch[1])] ?? []);
    return;
  }

  if (request.url === "/api/v1/media/policy") {
    json(response, 200, mediaPolicy);
    return;
  }

  json(response, 404, { error: { code: "not-found", message: "Route fictive introuvable." } });
});

server.listen(port, host, () => {
  console.log(`LOT06 mock API listening on http://${host}:${port}`);
});
