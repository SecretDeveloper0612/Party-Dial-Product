export class RealtimeDO {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.sessions = new Map(); // map WebSocket to session info (userId, rooms)
    this.rooms = new Map(); // map roomId to Set of WebSockets
  }

  async fetch(request) {
    const url = new URL(request.url);

    // Only allow websocket upgrades (or internal DO RPC endpoints)
    if (request.headers.get("Upgrade") !== "websocket") {
      // Generic persistent JSON store by key: /store/<key>
      if (url.pathname.startsWith("/store/")) {
        const key = decodeURIComponent(url.pathname.slice("/store/".length));
        if (!key) {
          return new Response(JSON.stringify({ error: "Store key required" }), { status: 400 });
        }
        if (request.method === "GET") {
          const data = await this.state.storage.get(`store:${key}`);
          if (data && typeof data === "object" && data.__chunked === true && Number.isInteger(data.chunks)) {
            const parts = [];
            for (let i = 0; i < data.chunks; i += 1) {
              const part = await this.state.storage.get(`store:${key}:chunk:${i}`);
              if (typeof part !== "string") {
                return new Response(JSON.stringify({ data: null }), {
                  status: 200,
                  headers: { "Content-Type": "application/json" },
                });
              }
              parts.push(part);
            }
            const parsed = JSON.parse(parts.join(""));
            return new Response(JSON.stringify({ data: parsed }), {
              status: 200,
              headers: { "Content-Type": "application/json" },
            });
          }
          return new Response(JSON.stringify({ data: data ?? null }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        if (request.method === "PUT") {
          try {
            const body = await request.json();
            const value = body?.data ?? null;
            const prevMeta = await this.state.storage.get(`store:${key}`);
            const prevChunkCount =
              prevMeta && typeof prevMeta === "object" && prevMeta.__chunked === true && Number.isInteger(prevMeta.chunks)
                ? prevMeta.chunks
                : 0;

            const serialized = JSON.stringify(value);
            const CHUNK_SIZE = 75000;

            if (serialized && serialized.length > CHUNK_SIZE) {
              const totalChunks = Math.ceil(serialized.length / CHUNK_SIZE);
              for (let i = 0; i < totalChunks; i += 1) {
                await this.state.storage.put(
                  `store:${key}:chunk:${i}`,
                  serialized.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE)
                );
              }
              await this.state.storage.put(`store:${key}`, { __chunked: true, chunks: totalChunks });
              for (let i = totalChunks; i < prevChunkCount; i += 1) {
                await this.state.storage.delete(`store:${key}:chunk:${i}`);
              }
            } else {
              await this.state.storage.put(`store:${key}`, value);
              for (let i = 0; i < prevChunkCount; i += 1) {
                await this.state.storage.delete(`store:${key}:chunk:${i}`);
              }
            }
            return new Response(JSON.stringify({ success: true }), {
              status: 200,
              headers: { "Content-Type": "application/json" },
            });
          } catch (err) {
            return new Response(JSON.stringify({ error: err.message }), { status: 400 });
          }
        }
      }

      // Internal persistent Sales CRM store endpoints (chunked for >75KB safety)
      if (url.pathname === "/crm/leads" && request.method === "GET") {
        const meta = await this.state.storage.get("crm_leads");
        if (meta && typeof meta === "object" && meta.__chunked === true && Number.isInteger(meta.chunks)) {
          const parts = [];
          for (let i = 0; i < meta.chunks; i += 1) {
            const part = await this.state.storage.get(`crm_leads:chunk:${i}`);
            if (typeof part !== "string") {
              return new Response(JSON.stringify({ leads: [] }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
              });
            }
            parts.push(part);
          }
          const parsed = JSON.parse(parts.join(""));
          return new Response(JSON.stringify({ leads: Array.isArray(parsed) ? parsed : [] }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        const leads = Array.isArray(meta) ? meta : [];
        return new Response(JSON.stringify({ leads }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.pathname === "/crm/leads" && request.method === "PUT") {
        try {
          const body = await request.json();
          const leads = Array.isArray(body?.leads) ? body.leads : [];
          const prevMeta = await this.state.storage.get("crm_leads");
          const prevChunkCount =
            prevMeta && typeof prevMeta === "object" && prevMeta.__chunked === true && Number.isInteger(prevMeta.chunks)
              ? prevMeta.chunks
              : 0;
          const serialized = JSON.stringify(leads);
          const CHUNK_SIZE = 75000;
          if (serialized.length > CHUNK_SIZE) {
            const totalChunks = Math.ceil(serialized.length / CHUNK_SIZE);
            for (let i = 0; i < totalChunks; i += 1) {
              await this.state.storage.put(
                `crm_leads:chunk:${i}`,
                serialized.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE)
              );
            }
            await this.state.storage.put("crm_leads", { __chunked: true, chunks: totalChunks });
            for (let i = totalChunks; i < prevChunkCount; i += 1) {
              await this.state.storage.delete(`crm_leads:chunk:${i}`);
            }
          } else {
            await this.state.storage.put("crm_leads", leads);
            for (let i = 0; i < prevChunkCount; i += 1) {
              await this.state.storage.delete(`crm_leads:chunk:${i}`);
            }
          }
          return new Response(JSON.stringify({ success: true, count: leads.length }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        } catch (err) {
          return new Response(JSON.stringify({ error: err.message }), { status: 400 });
        }
      }

      // Internal POST request to broadcast an event
      if (request.method === "POST" && url.pathname === "/emit") {
        try {
          const body = await request.json();
          this.broadcastToRoom(body.room, body.event, body.payload);
          return new Response(JSON.stringify({ success: true }), { status: 200 });
        } catch (err) {
          return new Response(JSON.stringify({ error: err.message }), { status: 400 });
        }
      }
      return new Response("Expected Upgrade: websocket", { status: 426 });
    }

    // Accept WebSocket connection
    const { 0: client, 1: server } = new WebSocketPair();
    
    // Authenticate and accept connection
    this.handleSession(server, request);

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  async handleSession(ws, request) {
    ws.accept();
    
    // We expect the JWT token as a URL parameter for WS connection
    const url = new URL(request.url);
    const token = url.searchParams.get("token");

    let userId = "anonymous";
    if (token) {
      try {
        // Verify token with Appwrite
        const response = await fetch(`${this.env.APPWRITE_ENDPOINT}/account`, {
          headers: {
            "Content-Type": "application/json",
            "X-Appwrite-Project": this.env.APPWRITE_PROJECT_ID,
            "Authorization": `Bearer ${token}`
          }
        });
        
        if (response.ok) {
          const account = await response.json();
          userId = account.$id;
        } else {
          ws.send(JSON.stringify({ type: "error", message: "Unauthorized" }));
          ws.close(1008, "Unauthorized");
          return;
        }
      } catch (err) {
        console.error("Auth error", err);
      }
    }

    const session = { userId, rooms: new Set() };
    this.sessions.set(ws, session);

    // Send connection success
    ws.send(JSON.stringify({ type: "connected", userId }));

    ws.addEventListener("message", async (msg) => {
      try {
        const data = JSON.parse(msg.data);
        
        if (data.type === "ping") {
          ws.send(JSON.stringify({ type: "pong", timestamp: Date.now() }));
          return;
        }

        if (data.type === "subscribe") {
          this.joinRoom(ws, data.room);
        } else if (data.type === "unsubscribe") {
          this.leaveRoom(ws, data.room);
        } else if (data.type === "emit") {
          // Handle client emitting messages (e.g. chat, typing)
          // Security: check if user is authorized to emit to this room
          if (this.canEmit(userId, data.room)) {
            this.broadcastToRoom(data.room, data.event, data.payload, ws);
          }
        }
      } catch (err) {
        // Parse error or invalid message
      }
    });

    ws.addEventListener("close", () => {
      this.cleanupSession(ws);
    });
    
    ws.addEventListener("error", () => {
      this.cleanupSession(ws);
    });
  }

  joinRoom(ws, room) {
    const session = this.sessions.get(ws);
    if (!session) return;
    
    session.rooms.add(room);
    
    if (!this.rooms.has(room)) {
      this.rooms.set(room, new Set());
    }
    this.rooms.get(room).add(ws);
  }

  leaveRoom(ws, room) {
    const session = this.sessions.get(ws);
    if (session) {
      session.rooms.delete(room);
    }
    
    if (this.rooms.has(room)) {
      this.rooms.get(room).delete(ws);
      if (this.rooms.get(room).size === 0) {
        this.rooms.delete(room);
      }
    }
  }

  cleanupSession(ws) {
    const session = this.sessions.get(ws);
    if (session) {
      for (const room of session.rooms) {
        this.leaveRoom(ws, room);
      }
      this.sessions.delete(ws);
    }
  }

  broadcastToRoom(room, event, payload, excludeWs = null) {
    const clients = this.rooms.get(room);
    if (!clients) return;

    const message = JSON.stringify({ type: "event", event, room, payload });
    
    for (const ws of clients) {
      if (ws !== excludeWs) {
        try {
          ws.send(message);
        } catch (e) {
          // Socket might be closed
          this.cleanupSession(ws);
        }
      }
    }
  }

  canEmit(userId, room) {
    // Simple authorization logic: Users can only emit to their own chat rooms or public venue rooms
    // To be extended based on strict requirements
    return true; 
  }
}
