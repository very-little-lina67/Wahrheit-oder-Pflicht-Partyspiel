/**
 * ==============================================================================
 * WAHRHEIT ODER PFLICHT - WEBSOCKET & REST CLIENT ADAPTER
 * ==============================================================================
 * Ersetzt das Firebase-SDK vollständig durch:
 * - Socket.io für latenzfreie Echtzeit-Kommunikation (< 15ms)
 * - REST-API für Benutzerkonten, Profile, Freundschaften, DMs und Admin
 * - 100% kompatible Schnittstelle für nahtlosen Spielbetrieb
 * ==============================================================================
 */

(function () {
    let inMemorySessionToken = "";
    function safeLsGet(key, fallback = "") {
        try {
            const val = localStorage.getItem(key);
            return val === null || val === undefined ? fallback : val;
        } catch (_) {
            return fallback;
        }
    }
    function normalizeClientPresenceValue(val) {
        const v = String(val || "").toLowerCase().trim();
        if (v === "away" || v === "dnd" || v === "offline" || v === "online") return v;
        return "";
    }

    if (typeof window !== "undefined" && typeof window.fetch === "function" && !window.fetch.__wopAuthWrapped) {
        const origFetch = window.fetch.bind(window);
        const wrappedFetch = function (input, init) {
            const urlStr = typeof input === "string" ? input : (input && input.url) || "";
            let isSameOriginApi = false;
            try {
                const parsed = new URL(urlStr, window.location.origin);
                isSameOriginApi = parsed.origin === window.location.origin && parsed.pathname.startsWith("/api/");
            } catch (_) {
                isSameOriginApi = urlStr.startsWith("/api/") || urlStr.startsWith("api/");
            }
            if (!isSameOriginApi) {
                return origFetch(input, init);
            }
            const opts = init ? { ...init } : {};
            if (!opts.credentials) opts.credentials = "same-origin";
            const headers = new Headers(opts.headers || (typeof input !== "string" && input && input.headers) || {});
            if (!headers.has("X-Requested-With")) {
                headers.set("X-Requested-With", "WOP-Client");
            }
            if (inMemorySessionToken && !headers.has("Authorization")) {
                headers.set("Authorization", "Bearer " + inMemorySessionToken);
            }
            opts.headers = headers;
            return origFetch(input, opts);
        };
        wrappedFetch.__wopAuthWrapped = true;
        window.fetch = wrappedFetch;
    }

    // 1. Socket.io Verbindung initialisieren
    let socket = null;
    if (typeof window !== "undefined") {
        window.__wopSetSessionToken = function (tok) {
            const nextToken = String(tok || "").trim();
            const changed = nextToken !== inMemorySessionToken;
            inMemorySessionToken = nextToken;
            if (socket) {
                socket.auth = { token: inMemorySessionToken };
                if (changed && inMemorySessionToken && socket.connected) {
                    try {
                        const email = (typeof myEmail !== "undefined" && myEmail) || window.myEmail || safeLsGet("wop_user_email_v6");
                        const name = (typeof myName !== "undefined" && myName) || window.myName || safeLsGet("wop_user_name_v6", "Spieler");
                        if (email) {
                            const isVisible = typeof document === "undefined"
                                ? true
                                : (document.visibilityState === "visible" && (typeof document.hasFocus !== "function" || document.hasFocus()));
                            socket.emit("auth:identify", {
                                email,
                                name,
                                currentLobby: window.activeLobbyCode || "",
                                token: inMemorySessionToken,
                                isVisible
                            });
                        }
                    } catch (_) {}
                }
            }
        };
        window.__wopGetSessionToken = function () {
            return inMemorySessionToken;
        };
    }

    try {
        if (typeof io !== "undefined") {
            socket = io({
                path: "/socket.io/",
                transports: ["polling", "websocket"],
                upgrade: true,
                rememberUpgrade: false,
                withCredentials: true,
                auth: (cb) => cb({ token: inMemorySessionToken }),
                reconnection: true,
                reconnectionAttempts: Infinity,
                reconnectionDelay: 800,
                reconnectionDelayMax: 15000,
                randomizationFactor: 0.4,
                // Längere Timeouts: mobile Netze (Android/5G) & Cloud-Proxys droppen sonst oft mit "timeout"
                timeout: 45000,
                forceNew: false,
                // Bei HTTPS immer wss nutzen
                secure: (typeof location !== "undefined" && location.protocol === "https:")
            });

            const isClientForeground = () => {
                if (typeof document === "undefined") return true;
                if (document.visibilityState !== "visible") return false;
                if (typeof document.hasFocus === "function" && !document.hasFocus()) return false;
                return true;
            };

            let pendingIdentify = null;
            let blockedByAuthKick = false;
            let transportErrorTimes = [];
            let pollingFallbackActive = false;
            let lastTransport = "polling";
            let consecutiveConnectErrors = 0;

            const activatePollingFallback = (sourceLabel) => {
                if (pollingFallbackActive) return;
                pollingFallbackActive = true;
                if (socket && socket.io && socket.io.opts) {
                    socket.io.opts.transports = ["polling"];
                    socket.io.opts.upgrade = false;
                }
                console.info("🔄 WebSocket-Upgrade nicht stabil (" + sourceLabel + ") – nutze stabil HTTP Long-Polling.");
            };

            const attachEngineListeners = () => {
                try {
                    const engine = socket && socket.io && socket.io.engine;
                    if (!engine || engine.__wopBound) return;
                    engine.__wopBound = true;
                    lastTransport = (engine.transport && engine.transport.name) || lastTransport;
                    engine.on("upgrade", (transport) => {
                        lastTransport = (transport && transport.name) || "websocket";
                    });
                    engine.on("upgradeError", () => {
                        // Upgrade fehlgeschlagen -> ruhig auf polling bleiben, kein harter Abbruch
                        if (!document.hidden && navigator.onLine !== false) {
                            const now = Date.now();
                            transportErrorTimes.push(now);
                            transportErrorTimes = transportErrorTimes.filter(ts => (now - ts) < 45000);
                            if (transportErrorTimes.length >= 2) {
                                activatePollingFallback("upgradeError");
                            }
                        }
                    });
                } catch (_) {}
            };

            socket.on("connect", () => {
                consecutiveConnectErrors = 0;
                attachEngineListeners();
                const transportName = (socket.io && socket.io.engine && socket.io.engine.transport && socket.io.engine.transport.name) || "?";
                lastTransport = transportName;
                console.log("✅ WebSocket verbunden mit WOP-Server [ID:", socket.id, "| Transport:", transportName + "]");
                const email = (pendingIdentify && pendingIdentify.email) || (typeof window !== "undefined" && window.myEmail) || safeLsGet("wop_user_email_v6");
                const name = (pendingIdentify && pendingIdentify.name) || (typeof window !== "undefined" && window.myName) || safeLsGet("wop_user_name_v6");
                const currentLobby = (pendingIdentify && pendingIdentify.currentLobby) || window.activeLobbyCode || "";
                if (email) {
                    socket.emit("auth:identify", {
                        email,
                        name,
                        currentLobby,
                        token: inMemorySessionToken,
                        isVisible: isClientForeground()
                    });
                }
                pendingIdentify = null;
                // Falls der Spieler in einer aktiven Lobby war: Sofort Raum wieder beitreten (Host mit lobby:create restoring)
                if (currentLobby) {
                    const savedLobby = (typeof window.getSavedLobbySession === "function") ? window.getSavedLobbySession() : null;
                    const isHostRole = savedLobby ? (savedLobby.role === "host") : !!window.isHost;
                    const isSpec = !isHostRole && savedLobby ? (savedLobby.isSpectator || savedLobby.role === "spectator") : false;
                    const accessory = safeLsGet("wop_equipped_accessory");
                    if (isHostRole) {
                        socket.emit("lobby:create", {
                            code: currentLobby,
                            restoring: true,
                            hostPlayer: { name: name || "Host", email, accessory }
                        }, (cb) => {
                            if (cb && cb.success === false) {
                                const err = String(cb.error || "").toLowerCase();
                                if (err.includes("nicht gefunden") || err.includes("not found")) {
                                    try {
                                        if (typeof window.clearSavedLobbySession === "function") window.clearSavedLobbySession();
                                    } catch (_) {}
                                    window.activeLobbyCode = "";
                                }
                            }
                        });
                    } else {
                        socket.emit("lobby:join", {
                            code: currentLobby,
                            player: { name: name || "Spieler", email, accessory },
                            isSpectator: isSpec
                        }, (cb) => {
                            if (cb && cb.success === false) {
                                const err = String(cb.error || "").toLowerCase();
                                if (err.includes("nicht gefunden") || err.includes("not found")) {
                                    try {
                                        if (typeof window.clearSavedLobbySession === "function") window.clearSavedLobbySession();
                                    } catch (_) {}
                                    window.activeLobbyCode = "";
                                }
                            }
                        });
                    }
                }
            });

            // Sichtbarkeitsstatus an Server übermitteln (unterdrückt System-Push nur wenn App aktiv im Vordergrund ist)
            const reportVisibility = () => {
                if (socket && !blockedByAuthKick) {
                    if (!socket.connected) {
                        // Verbinden, sobald Tab sichtbar ist & Socket.IO nicht ohnehin verbindet
                        if ((typeof document === "undefined" || document.visibilityState === "visible") && !socket.active) {
                            socket.connect();
                        }
                    } else {
                        socket.emit("user:visibility", {
                            isVisible: isClientForeground()
                        });
                    }
                }
            };
            document.addEventListener("visibilitychange", () => {
                reportVisibility();
                if (!document.hidden && window.activeLobbyCode && typeof window.scheduleLobbyReconnect === "function") {
                    window.scheduleLobbyReconnect();
                }
            });
            window.addEventListener("focus", reportVisibility);
            window.addEventListener("blur", reportVisibility);
            window.addEventListener("pageshow", () => {
                reportVisibility();
                if (socket && socket.connected && !blockedByAuthKick) {
                    const email = (typeof myEmail !== "undefined" && myEmail) || (typeof window !== "undefined" && window.myEmail) || safeLsGet("wop_user_email_v6");
                    const name = (typeof myName !== "undefined" && myName) || (typeof window !== "undefined" && window.myName) || safeLsGet("wop_user_name_v6", "Spieler");
                    if (email) {
                        socket.emit("auth:identify", {
                            email,
                            name,
                            currentLobby: window.activeLobbyCode || "",
                            token: inMemorySessionToken,
                            isVisible: isClientForeground()
                        });
                    }
                }
            });

            let serverDisconnectTimes = [];

            // Bei Schließen / Taskwechsel sofort Sichtbarkeit auf false setzen & ggf. Offline-Beacon senden
            window.addEventListener("pagehide", (event) => {
                if (socket && socket.connected) {
                    try {
                        socket.emit("user:visibility", { isVisible: false });
                    } catch (_) {}
                }
                if (event && event.persisted) {
                    return;
                }
                const currentLobby = window.activeLobbyCode || "";
                if (currentLobby) {
                    // Spieler ist in einer aktiven Spielrunde! Spielzeit lokal vormerken (für Tab-Schließen), kein hartes Offline-Signal senden
                    try {
                        if (typeof window.markPendingPlayTimeOnPageHide === "function") {
                            window.markPendingPlayTimeOnPageHide();
                        }
                    } catch (_) {}
                    return;
                }
                const email = (typeof myEmail !== "undefined" && myEmail) || (typeof window !== "undefined" && window.myEmail) || localStorage.getItem("wop_user_email_v6");
                const socketId = (socket && socket.id) ? socket.id : "";
                if (email && typeof fetch === "function") {
                    try {
                        fetch("/api/user/offline", {
                            method: "POST",
                            keepalive: true,
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ email, socketId })
                        }).catch(() => {});
                    } catch (_) {}
                }
            });

            socket.on("lobby:chat_history", (data) => {
                if (data && Array.isArray(data.messages)) {
                    window.dispatchEvent(new CustomEvent("wop:chat_history", { detail: data }));
                }
            });

            socket.on("disconnect", (reason) => {
                // Bei wiederholtem transport error (z. B. instabiler WebSocket-Upgrade über Proxy/Mobilfunk)
                // für diese Sitzung sauber auf HTTP Long-Polling zurückfallen, damit keine Endlosschleife entsteht.
                if (reason === "transport error") {
                    const isActiveForeground = (typeof document === "undefined" || !document.hidden) && (typeof navigator === "undefined" || navigator.onLine !== false);
                    if (!pollingFallbackActive && isActiveForeground && lastTransport === "websocket") {
                        const now = Date.now();
                        transportErrorTimes.push(now);
                        transportErrorTimes = transportErrorTimes.filter(ts => (now - ts) < 45000);
                        if (transportErrorTimes.length >= 2) {
                            activatePollingFallback("transport error");
                        }
                    }
                    console.info("🔄 WebSocket-Verbindung nach Transport-Unterbrechung wird neu aufgebaut...");
                    return;
                }

                // Bei "io server disconnect" stoppt Socket.IO den Auto-Reconnect absichtlich ->
                // sauber neu verbinden, wenn kein Account-Bann/Löschung vorliegt.
                if (reason === "io server disconnect") {
                    if (blockedByAuthKick) {
                        console.warn("⚠️ WebSocket getrennt:", reason);
                        return;
                    }
                    const now = Date.now();
                    serverDisconnectTimes.push(now);
                    serverDisconnectTimes = serverDisconnectTimes.filter(ts => (now - ts) < 20000);
                    if (serverDisconnectTimes.length >= 2) {
                        console.warn("⚠️ WebSocket getrennt:", reason);
                    } else {
                        console.info("🔄 WebSocket wird neu verbunden:", reason);
                    }
                    const retryDelay = Math.min(5000, 500 * serverDisconnectTimes.length);
                    setTimeout(() => {
                        if (socket && !socket.connected && !socket.active && !blockedByAuthKick) {
                            socket.connect();
                        }
                    }, retryDelay);
                    return;
                }

                if (reason !== "io client disconnect") {
                    console.info("ℹ️ WebSocket getrennt:", reason);
                }
            });

            let _lastWsErrLog = 0;
            socket.on("connect_error", (err) => {
                consecutiveConnectErrors += 1;
                const msg = (err && err.message) ? String(err.message) : "connect_error";
                const isWsTransportErr = /websocket/i.test(msg);
                const isActiveForeground = (typeof document === "undefined" || !document.hidden) && (typeof navigator === "undefined" || navigator.onLine !== false);
                if (isWsTransportErr && !pollingFallbackActive && isActiveForeground) {
                    const now = Date.now();
                    transportErrorTimes.push(now);
                    transportErrorTimes = transportErrorTimes.filter(ts => (now - ts) < 45000);
                    if (transportErrorTimes.length >= 2) {
                        activatePollingFallback("connect_error");
                    }
                }
                if (consecutiveConnectErrors >= 2) {
                    console.warn("WebSocket Verbindungsfehler:", msg);
                    const now = Date.now();
                    // Max. 1 Eintrag / 30s – kein Spam im Feedback
                    if (window.__wopServerErrors && (now - _lastWsErrLog > 30000)) {
                        _lastWsErrLog = now;
                        window.__wopServerErrors.push({
                            url: (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/socket.io/",
                            method: "WS",
                            status: 0,
                            statusText: "WebSocket Connect Error",
                            error: msg,
                            at: new Date().toISOString(),
                            timestamp: now
                        });
                        if (window.__wopServerErrors.length > 30) window.__wopServerErrors.shift();
                    }
                } else {
                    console.info("🔄 WebSocket Neuverbindung läuft (" + msg + ")...");
                }
            });
        } else {
            console.warn("⚠️ Socket.io Client-Bibliothek nicht verfügbar. Fallback auf REST.");
        }
    } catch (e) {
        console.error("Fehler bei Socket.io Initialisierung:", e);
    }

    window.wopSocket = socket;

    // Globale Identifikation für Socket.io (bei Login oder Reconnect aufrufbar)
    window.wopIdentify = function(email, name, currentLobby = "") {
        if (!email) return;
        const isVisible = typeof document === "undefined"
            ? true
            : (document.visibilityState === "visible" && (typeof document.hasFocus !== "function" || document.hasFocus()));
        if (socket && socket.connected) {
            socket.emit("auth:identify", {
                email,
                name: name || "Spieler",
                currentLobby,
                token: inMemorySessionToken,
                isVisible
            });
        } else {
            pendingIdentify = { email, name, currentLobby };
            if (socket && !socket.active && !blockedByAuthKick) {
                try { socket.connect(); } catch (_) {}
            }
        }
    };

    window.wopDeidentify = function(email) {
        pendingIdentify = null;
        if (socket && socket.connected) {
            socket.emit("auth:logout", { email: email || "" });
        }
    };

    // Periodischer Heartbeat hält Socket-Status und In-App-Aktivität auf dem Server synchron
    setInterval(() => {
        if (socket && socket.connected) {
            const email = (typeof myEmail !== "undefined" && myEmail) || (typeof window !== "undefined" && window.myEmail) || safeLsGet("wop_user_email_v6");
            if (email) {
                const isVisible = typeof document === "undefined"
                    ? true
                    : (document.visibilityState === "visible" && (typeof document.hasFocus !== "function" || document.hasFocus()));
                socket.emit("user:heartbeat", {
                    email,
                    currentLobby: window.activeLobbyCode || "",
                    token: inMemorySessionToken,
                    isVisible
                });
            }
        }
    }, 25000);

    // 2. Firebase FieldValue Kompatibilität
    window.firebase = {
        apps: [{ name: "[DEFAULT]" }],
        initializeApp: () => {},
        firestore: Object.assign(() => window.db, {
            FieldValue: {
                serverTimestamp: () => new Date().toISOString(),
                delete: () => undefined,
                arrayUnion: (...items) => ({ __op: "arrayUnion", items }),
                arrayRemove: (...items) => ({ __op: "arrayRemove", items })
            },
            setLogLevel: () => {}
        })
    };

    // Callback-Register für Snapshot-Listener
    const listeners = {
        invites: new Set(),
        friendRequests: new Set(),
        directMessages: new Set(),
        lobbyUsers: new Set(),
        lobbyHost: new Set(),
        lobbyState: new Set(),
        friends: new Set()
    };

    // Socket Event-Verteilung auf registrierte Snapshot-Listener
    if (socket) {
        socket.on("social:invite_received", (invite) => {
            listeners.invites.forEach(cb => {
                try {
                    cb({
                        docChanges: () => [{
                            type: "added",
                            doc: { id: invite.id, data: () => invite }
                        }],
                        docs: [{ id: invite.id, data: () => invite }]
                    });
                } catch (e) { console.error(e); }
            });
        });

        socket.on("social:friend_request_received", (req) => {
            listeners.friendRequests.forEach(cb => {
                try {
                    cb({
                        docs: [{ id: req.id, data: () => req }]
                    });
                } catch (e) { console.error(e); }
            });
        });

        socket.on("social:friends_updated", () => {
            listeners.friends.forEach(cb => {
                try { cb(); } catch (e) {}
            });
        });

        socket.on("auth:identified", (payload) => {
            try {
                if (payload && payload.presenceStatus) {
                    const normalized = normalizeClientPresenceValue(payload.presenceStatus);
                    if (normalized) localStorage.setItem("wop_presence_status_v1", normalized);
                }
                window.dispatchEvent(new CustomEvent("wop:presence", { detail: { ...(payload || {}), selfSync: true } }));
            } catch (e) { /* ignore */ }
        });

        // Live Presence (online / away / dnd / offline) – sofort überall
        socket.on("social:presence", (payload) => {
            try {
                window.dispatchEvent(new CustomEvent("wop:presence", { detail: payload || {} }));
            } catch (e) { /* ignore */ }
            listeners.friends.forEach(cb => {
                try { cb(); } catch (e) {}
            });
        });

        socket.on("user:profile_updated", (payload) => {
            try {
                window.dispatchEvent(new CustomEvent("wop:user_profile_updated", { detail: payload || {} }));
            } catch (e) { /* ignore */ }
        });

        socket.on("dm:incoming", (msg) => {
            listeners.directMessages.forEach(cb => {
                try {
                    cb({
                        docChanges: () => [{
                            type: "added",
                            doc: { id: msg.id, data: () => msg }
                        }],
                        docs: [{ id: msg.id, data: () => msg }]
                    });
                } catch (e) { console.error(e); }
            });
        });

        socket.on("lobby:players_updated", ({ players }) => {
            if (typeof window.handleIncomingData === "function") {
                window.handleIncomingData({ type: "UPDATE_PLAYERS", players });
            }
            listeners.lobbyUsers.forEach(cb => {
                try {
                    const docs = (players || []).map(p => ({
                        id: p.email || p.name,
                        data: () => ({
                            name: p.name,
                            displayName: p.name,
                            accessory: p.accessory,
                            eliminated: p.eliminated,
                            isSpectator: p.isSpectator,
                            currentLobby: window.activeLobbyCode || ""
                        })
                    }));
                    cb({
                        forEach: (fn) => docs.forEach(fn),
                        docs
                    });
                } catch (e) { console.error(e); }
            });
        });

        socket.on("lobby:data", (data) => {
            // Direkte Weiterleitung an handleIncomingData (verhindert Doppelausführung)
            if (typeof window.handleIncomingData === "function") {
                window.handleIncomingData(data);
            } else {
                listeners.lobbyHost.forEach(cb => {
                    try {
                        cb({
                            exists: true,
                            data: () => ({
                                currentLobby: window.activeLobbyCode || "",
                                hostMessage: { seq: Date.now(), data, recent: [{ seq: Date.now(), data }] }
                            })
                        });
                    } catch (e) { console.error(e); }
                });
            }
        });

        socket.on("lobby:state", (state) => {
            listeners.lobbyState.forEach(cb => {
                try {
                    cb({
                        exists: true,
                        data: () => state
                    });
                } catch (e) { console.error(e); }
            });
        });

        socket.on("lobby:closed", (data) => {
            if (typeof window.handleLobbyClosed === "function") {
                window.handleLobbyClosed(data);
            }
        });

        socket.on("auth:banned", async (data) => {
            try { blockedByAuthKick = true; } catch (_) {}
            const msg = (data && data.message) || "Dein Konto wurde gesperrt.";
            try {
                localStorage.removeItem("wop_user_email_v6");
                localStorage.removeItem("wop_user_name_v6");
            } catch (_) {}
            try {
                if (typeof window.customAlert === "function") {
                    await window.customAlert(msg);
                } else {
                    alert(msg);
                }
            } catch (_) {}
            try {
                if (typeof window.logoutUser === "function") await window.logoutUser();
                else location.reload();
            } catch (_) { location.reload(); }
        });

        socket.on("auth:deleted", async (data) => {
            try { blockedByAuthKick = true; } catch (_) {}
            const msg = (data && data.message) || "Dein Konto wurde gelöscht.";
            try {
                localStorage.removeItem("wop_user_email_v6");
                localStorage.removeItem("wop_user_name_v6");
                if (typeof window !== "undefined") {
                    window.myEmail = "";
                    window.myName = "";
                    try {
                        if (typeof window.customAlert === "function") {
                            await window.customAlert(msg);
                        } else {
                            alert(msg);
                        }
                    } catch (_) {}
                    location.reload();
                }
            } catch (_) {}
        });

        socket.on("feedback:status_updated", (data) => {
            try {
                window.dispatchEvent(new CustomEvent("wop:feedback_status", { detail: data || {} }));
            } catch (_) {}
        });

        socket.on("feedback:pending_notifications", (data) => {
            try {
                window.dispatchEvent(new CustomEvent("wop:feedback_pending", { detail: data || {} }));
            } catch (_) {}
        });

        socket.on("filters:updated", (data) => {
            try {
                window.dispatchEvent(new CustomEvent("wop:filters_updated", { detail: data || {} }));
            } catch (_) {}
        });

        socket.on("stickers:updated", (data) => {
            try {
                window.dispatchEvent(new CustomEvent("wop:stickers_updated", { detail: data || {} }));
            } catch (_) {}
        });

        socket.on("admin:application_new", (data) => {
            try {
                window.dispatchEvent(new CustomEvent("wop:admin_application_new", { detail: data || {} }));
            } catch (_) {}
        });

        socket.on("events:updated", (data) => {
            try {
                window.dispatchEvent(new CustomEvent("wop:events_updated", { detail: data || {} }));
            } catch (_) {}
        });
    }

    // 3. Database Adapter
    window.db = {
        settings: () => {},
        batch: () => ({
            update: () => {},
            set: () => {},
            delete: () => {},
            commit: async () => {}
        }),
        collection: (collectionName) => {
            return new CollectionReference(collectionName);
        }
    };

    class CollectionReference {
        constructor(name, queryFilters = []) {
            this.name = name;
            this.queryFilters = queryFilters;
            this.limitVal = 100;
        }

        where(field, op, value) {
            return new CollectionReference(this.name, [...this.queryFilters, { field, op, value }]);
        }

        orderBy(field, direction = "asc") {
            this.orderByField = field;
            this.orderDirection = direction;
            return this;
        }

        limit(n) {
            this.limitVal = n;
            return this;
        }

        doc(docId) {
            return new DocumentReference(this.name, docId);
        }

        async add(data) {
            const cleanData = processFieldValues(data);
            if (this.name === "feedback") {
                const res = await fetch("/api/feedback", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(cleanData)
                });
                const resData = await res.json();
                return { id: resData.id || "fb_" + Date.now() };
            }

            if (this.name === "invites") {
                if (!cleanData.fromEmail) {
                    cleanData.fromEmail = safeLsGet("wop_user_email_v6");
                }
                const res = await fetch("/api/social/invite", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(cleanData)
                });
                const resData = await res.json().catch(() => ({}));
                if (!res.ok) {
                    throw new Error(resData.error || "Fehler beim Senden der Einladung");
                }
                return { id: resData.invite?.id || "inv_" + Date.now() };
            }

            if (this.name === "friendRequests") {
                const res = await fetch("/api/social/friend-request", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(cleanData)
                });
                const resData = await res.json();
                return { id: resData.request?.id || "fr_" + Date.now() };
            }

            if (this.name === "directMessages") {
                const res = await fetch("/api/dm/send", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        fromEmail: cleanData.fromEmail,
                        fromName: cleanData.fromName || "",
                        toEmail: cleanData.toEmail,
                        text: cleanData.text
                    })
                });
                const resData = await res.json().catch(() => ({}));
                if (!res.ok) {
                    throw new Error(resData.error || ("DM send failed: HTTP " + res.status));
                }
                const msg = resData.message || resData;
                return { id: msg.id || ("dm_" + Date.now()), message: msg };
            }

            return { id: "item_" + Date.now() };
        }

        async get() {
            if (this.name === "users") {
                const currentLobbyFilter = this.queryFilters.find(f => f.field === "currentLobby");
                if (currentLobbyFilter) {
                    const lobbyCode = String(currentLobbyFilter.value || "").trim().toLowerCase();
                    try {
                        const res = await fetch(`/api/lobby/${encodeURIComponent(lobbyCode)}`);
                        if (res.ok) {
                            const data = await res.json();
                            const lobby = data.lobby;
                            if (lobby) {
                                const docs = [];
                                if (lobby.hostEmail) {
                                    docs.push({
                                        id: lobby.hostEmail,
                                        data: () => ({
                                            email: lobby.hostEmail,
                                            name: lobby.hostName || "Host",
                                            displayName: lobby.hostName || "Host",
                                            lobbyRole: "host",
                                            currentLobby: lobbyCode,
                                            lobbyHostEmail: lobby.hostEmail,
                                            isOnline: true
                                        })
                                    });
                                }
                                (lobby.players || []).forEach(p => {
                                    if (p.email && p.email.toLowerCase() === (lobby.hostEmail || "").toLowerCase()) {
                                        return;
                                    }
                                    docs.push({
                                        id: p.email || p.name,
                                        data: () => ({
                                            ...p,
                                            name: p.name,
                                            displayName: p.name,
                                            lobbyRole: p.isSpectator ? "spectator" : "player",
                                            currentLobby: lobbyCode,
                                            lobbyHostEmail: lobby.hostEmail,
                                            isOnline: true
                                        })
                                    });
                                });
                                return createSnapshot(docs);
                            }
                        }
                    } catch (e) {
                        console.warn("Fehler beim Abruf von Lobby-Nutzern:", e);
                    }
                    return createSnapshot([]);
                }

                const isOnlineFilter = this.queryFilters.find(f => f.field === "isOnline");
                if (isOnlineFilter) {
                    const res = await fetch("/api/users/online");
                    const data = await res.json();
                    const userList = (Array.isArray(data.users) && data.users.length)
                        ? data.users
                        : (data.online || []).map(email => ({ email, isOnline: true }));
                    const docs = userList.map(u => ({
                        id: u.email,
                        data: () => u
                    }));
                    return createSnapshot(docs);
                }

                // Rangliste / User-Liste: öffentlicher Endpoint (inkl. monthlyCoins)
                // Fallback auf Admin-Endpoint falls vorhanden
                let list = null;
                try {
                    const lbRes = await fetch("/api/leaderboard");
                    if (lbRes.ok) {
                        list = await lbRes.json();
                    }
                } catch (e) {}
                if (!list) {
                    const requester = localStorage.getItem("wop_user_email_v6") || "";
                    const res = await fetch(`/api/admin/users?requester=${encodeURIComponent(requester)}`);
                    if (res.ok) {
                        list = await res.json();
                    }
                }
                if (list && Array.isArray(list)) {
                    const docs = list.map(u => ({
                        id: u.email,
                        data: () => u
                    }));
                    return createSnapshot(docs);
                }
                return createSnapshot([]);
            }

            if (this.name === "feedback") {
                const requester = safeLsGet("wop_user_email_v6");
                const res = await fetch(`/api/admin/feedback?requester=${encodeURIComponent(requester)}`);
                if (res.ok) {
                    const list = await res.json();
                    const docs = (list || []).map(fb => ({
                        id: fb.id,
                        data: () => fb
                    }));
                    return createSnapshot(docs);
                }
                return createSnapshot([]);
            }

            if (this.name === "friendRequests") {
                const toEmailFilter = this.queryFilters.find(f => f.field === "toEmail");
                const email = toEmailFilter ? toEmailFilter.value : safeLsGet("wop_user_email_v6");
                const res = await fetch(`/api/social/requests?email=${encodeURIComponent(email)}`);
                if (res.ok) {
                    const list = await res.json();
                    const docs = (list || []).map(r => ({
                        id: r.id,
                        data: () => r
                    }));
                    return createSnapshot(docs);
                }
                return createSnapshot([]);
            }

            if (this.name === "directMessages") {
                const me = safeLsGet("wop_user_email_v6").trim().toLowerCase();
                const toFilter = this.queryFilters.find(f => f.field === "toEmail");
                const fromFilter = this.queryFilters.find(f => f.field === "fromEmail");
                const readFilter = this.queryFilters.find(f => f.field === "read");

                const toVal = toFilter ? String(toFilter.value).trim().toLowerCase() : "";
                const fromVal = fromFilter ? String(fromFilter.value).trim().toLowerCase() : "";
                const other = (toVal && toVal !== me) ? toVal : (fromVal && fromVal !== me ? fromVal : "");

                if (other) {
                    const res = await fetch(`/api/dm/history?me=${encodeURIComponent(me)}&other=${encodeURIComponent(other)}&limit=${this.limitVal || 50}`);
                    if (res.ok) {
                        const list = await res.json();
                        const docs = (list || []).map(m => ({
                            id: m.id,
                            data: () => ({
                                ...m,
                                createdAt: { toMillis: () => Date.parse(m.createdAt) || 0, toDate: () => new Date(m.createdAt) }
                            })
                        }));
                        return createSnapshot(docs);
                    }
                } else if (readFilter && (readFilter.value === false || readFilter.value === 0)) {
                    // Ungelesene Nachrichten abfragen
                    const res = await fetch(`/api/dm/unread-count?email=${encodeURIComponent(me)}`);
                    if (res.ok) {
                        const data = await res.json();
                        const count = data.unread || 0;
                        const docs = Array.from({ length: count }, (_, idx) => ({
                            id: `unread_${idx}`,
                            data: () => ({ read: false, toEmail: me })
                        }));
                        return createSnapshot(docs);
                    }
                } else {
                    // Konversationen / Posteingang abrufen
                    const res = await fetch(`/api/dm/conversations?email=${encodeURIComponent(me)}`);
                    if (res.ok) {
                        const list = await res.json();
                        const docs = (list || []).map(m => ({
                            id: m.id,
                            data: () => ({
                                ...m,
                                toName: m.partnerName,
                                fromName: m.partnerName,
                                createdAt: { toMillis: () => Date.parse(m.createdAt) || 0, toDate: () => new Date(m.createdAt) }
                            })
                        }));
                        return createSnapshot(docs);
                    }
                }
                return createSnapshot([]);
            }

            return createSnapshot([]);
        }

        onSnapshot(callback) {
            if (this.name === "invites") {
                listeners.invites.add(callback);
                // Initialer Abruf
                const toEmailFilter = this.queryFilters.find(f => f.field === "toEmail");
                const email = toEmailFilter ? toEmailFilter.value : safeLsGet("wop_user_email_v6");
                if (email) {
                    fetch(`/api/social/invites?email=${encodeURIComponent(email)}`)
                        .then(r => r.json())
                        .then(list => {
                            if (Array.isArray(list) && list.length) {
                                callback({
                                    docChanges: () => list.map(inv => ({
                                        type: "added",
                                        doc: { id: inv.id, data: () => inv }
                                    })),
                                    docs: list.map(inv => ({ id: inv.id, data: () => inv }))
                                });
                            }
                        }).catch(() => {});
                }
                return () => listeners.invites.delete(callback);
            }

            if (this.name === "friendRequests") {
                listeners.friendRequests.add(callback);
                return () => listeners.friendRequests.delete(callback);
            }

            if (this.name === "directMessages") {
                listeners.directMessages.add(callback);
                return () => listeners.directMessages.delete(callback);
            }

            if (this.name === "users") {
                listeners.lobbyUsers.add(callback);
                return () => listeners.lobbyUsers.delete(callback);
            }

            return () => {};
        }
    }

    class DocumentReference {
        constructor(collectionName, docId) {
            this.collectionName = collectionName;
            this.id = docId;
        }

        async get() {
            if (this.collectionName === "users") {
                const res = await fetch(`/api/user/profile?email=${encodeURIComponent(this.id)}`);
                if (res.ok) {
                    const data = await res.json();
                    return {
                        exists: true,
                        status: res.status,
                        id: this.id,
                        data: () => data
                    };
                }
                const errData = await res.json().catch(() => ({}));
                return {
                    exists: false,
                    unauthorized: res.status === 401,
                    notFound: res.status === 404,
                    banned: Boolean(res.status === 403 && errData && errData.banned),
                    status: res.status,
                    error: (errData && errData.error) || "",
                    id: this.id,
                    data: () => null
                };
            }

            if (this.collectionName === "lobbies") {
                const res = await fetch(`/api/lobby/${encodeURIComponent(this.id)}`);
                if (res.ok) {
                    const data = await res.json();
                    const l = data.lobby || {};
                    return {
                        exists: true,
                        id: this.id,
                        data: () => ({
                            ...(l.state || {}),
                            ...l,
                            code: this.id,
                            hostEmail: l.hostEmail || ""
                        })
                    };
                }
                return { exists: false, id: this.id, data: () => null };
            }

            return { exists: false, id: this.id, data: () => null };
        }

        async set(data, options = {}) {
            const cleanData = processFieldValues(data);

            if (this.collectionName === "users") {
                // Host / Client Nachrichten sofort über Socket senden, wenn vorhanden
                if (cleanData.hostMessage && socket && window.activeLobbyCode) {
                    socket.emit("lobby:data", {
                        code: window.activeLobbyCode,
                        data: cleanData.hostMessage.data
                    });
                }
                if (cleanData.lobbyMessage && socket && window.activeLobbyCode) {
                    socket.emit("lobby:data", {
                        code: window.activeLobbyCode,
                        data: cleanData.lobbyMessage.data
                    });
                }

                // Freundschaftsänderungen direkt synchronisieren
                if (data.friends && typeof data.friends === "object") {
                    if (data.friends.__op === "arrayUnion") {
                        const items = Array.isArray(data.friends.items) ? data.friends.items : [];
                        for (const f of items) {
                            fetch("/api/social/accept-request", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ userEmail: this.id, friendEmail: f })
                            }).catch(() => {});
                        }
                    } else if (data.friends.__op === "arrayRemove") {
                        const items = Array.isArray(data.friends.items) ? data.friends.items : [];
                        for (const f of items) {
                            fetch("/api/social/remove-friend", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ userEmail: this.id, friendEmail: f })
                            }).catch(() => {});
                        }
                    }
                }

                // Profil in SQLite sichern
                const res = await fetch("/api/user/profile", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: this.id, ...cleanData })
                });
                if (!res.ok) {
                    const errBody = await res.json().catch(() => ({}));
                    throw new Error(errBody.error || ("HTTP " + res.status));
                }
                return;
            }

            if (this.collectionName === "lobbies") {
                if (socket && socket.connected) {
                    socket.emit("lobby:state_sync", {
                        code: this.id,
                        state: cleanData
                    });
                }
                return;
            }
        }

        async update(data) {
            return this.set(data, { merge: true });
        }

        async delete() {
            if (this.collectionName === "invites") {
                await fetch(`/api/social/invite/${encodeURIComponent(this.id)}`, { method: "DELETE" });
                return;
            }
            if (this.collectionName === "feedback") {
                const requester = safeLsGet("wop_user_email_v6");
                await fetch(`/api/admin/feedback/${encodeURIComponent(this.id)}?requester=${encodeURIComponent(requester)}`, { method: "DELETE" });
                return;
            }
            if (this.collectionName === "friendRequests") {
                await fetch("/api/social/decline-request", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ reqId: this.id })
                });
                return;
            }
            if (this.collectionName === "users") {
                const requester = String(
                    (typeof window !== "undefined" && window.myEmail)
                    || safeLsGet("wop_user_email_v6")
                    || ""
                ).trim().toLowerCase();
                const res = await fetch("/api/admin/user", {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ requester, email: this.id })
                });
                if (!res.ok) {
                    let errText = "Löschen fehlgeschlagen";
                    try {
                        const data = await res.json();
                        if (data && data.error) errText = data.error;
                    } catch (_) {}
                    throw new Error(errText);
                }
                return;
            }
        }

        onSnapshot(callback) {
            if (this.collectionName === "lobbies") {
                listeners.lobbyState.add(callback);
                // Einmaligen initialen Stand holen
                this.get().then(snap => {
                    if (snap.exists) callback(snap);
                }).catch(() => {});
                return () => listeners.lobbyState.delete(callback);
            }

            if (this.collectionName === "users") {
                listeners.lobbyHost.add(callback);
                return () => listeners.lobbyHost.delete(callback);
            }

            return () => {};
        }
    }

    function createSnapshot(docs) {
        return {
            empty: docs.length === 0,
            size: docs.length,
            docs: docs,
            forEach: (fn) => docs.forEach(fn)
        };
    }

    function processFieldValues(obj) {
        if (!obj || typeof obj !== "object") return obj;
        const result = Array.isArray(obj) ? [] : {};
        for (const [k, v] of Object.entries(obj)) {
            if (v && typeof v === "object" && v.__op) {
                // FieldValue Operation
                if (v.__op === "arrayUnion") {
                    result[k + "ToAdd"] = v.items;
                    result[k] = v.items;
                } else if (v.__op === "arrayRemove") {
                    result[k + "ToRemove"] = v.items;
                    result[k] = [];
                }
            } else if (v !== undefined) {
                result[k] = v;
            }
        }
        return result;
    }

    // ==============================================================================
    // 4. CUSTOM DESIGN DIALOG POPUPS (Ersetzt Browser alert & confirm)
    // ==============================================================================
    const dialogQueue = [];
    let isDialogOpen = false;

    function detectIcon(msg, isConfirm) {
        if (!msg) return isConfirm ? "❓" : "ℹ️";
        if (msg.includes("🚨") || msg.includes("⚠️") || msg.includes("Achtung") || msg.includes("unwiderruflich")) return "⚠️";
        if (msg.includes("🎉") || msg.includes("Erfolgreich") || msg.includes("erfolgreich") || msg.includes("bestätigt")) return "🎉";
        if (msg.includes("❌") || msg.includes("Fehler") || msg.includes("Error") || msg.includes("fehlgeschlagen")) return "❌";
        if (msg.includes("👥") || msg.includes("Freund")) return "👥";
        if (msg.includes("💬") || msg.includes("Chat")) return "💬";
        if (msg.includes("🚀") || msg.includes("Lobby")) return "🚀";
        if (msg.includes("🗑️") || msg.includes("löschen")) return "🗑️";
        return isConfirm ? "❓" : "ℹ️";
    }

    function detectTitle(msg, isConfirm, isPrompt) {
        const lang = window.currentLang === "nl" ? "nl" : (window.currentLang === "en" ? "en" : "de");
        if (isPrompt) return lang === "en" ? "Input" : lang === "nl" ? "Invoer" : "Eingabe";
        if (isConfirm) return lang === "en" ? "Confirmation" : lang === "nl" ? "Bevestiging" : "Bestätigung";
        if (msg && (msg.includes("Fehler") || msg.includes("Error"))) return lang === "en" ? "Error" : lang === "nl" ? "Fout" : "Hinweis";
        if (msg && (msg.includes("Erfolgreich") || msg.includes("Success"))) return lang === "en" ? "Success" : lang === "nl" ? "Succes" : "Erfolg";
        return lang === "en" ? "Notification" : lang === "nl" ? "Melding" : "Hinweis";
    }

    window.customAlert = function (message, customTitle) {
        return new Promise((resolve) => {
            dialogQueue.push({
                type: "alert",
                message: String(message || ""),
                title: customTitle,
                resolve
            });
            processNextDialog();
        });
    };

    window.customConfirm = function (message, customTitle) {
        return new Promise((resolve) => {
            dialogQueue.push({
                type: "confirm",
                message: String(message || ""),
                title: customTitle,
                resolve
            });
            processNextDialog();
        });
    };

    window.customPrompt = function (message, defaultValue, customTitle, placeholder) {
        return new Promise((resolve) => {
            dialogQueue.push({
                type: "prompt",
                message: String(message || ""),
                defaultValue: defaultValue !== undefined && defaultValue !== null ? String(defaultValue) : "",
                placeholder: placeholder !== undefined && placeholder !== null ? String(placeholder) : "",
                title: customTitle,
                resolve
            });
            processNextDialog();
        });
    };

    // Globalen alert überschreiben
    window.alert = function (msg) {
        window.customAlert(msg);
    };

    function processNextDialog() {
        if (isDialogOpen || dialogQueue.length === 0) return;
        const current = dialogQueue.shift();
        isDialogOpen = true;

        const overlay = document.getElementById("wop-custom-dialog-overlay");
        const iconEl = document.getElementById("wop-dialog-icon");
        const titleEl = document.getElementById("wop-dialog-title");
        const msgEl = document.getElementById("wop-dialog-msg");
        const inputEl = document.getElementById("wop-dialog-input");
        const okBtn = document.getElementById("wop-dialog-ok");
        const cancelBtn = document.getElementById("wop-dialog-cancel");

        if (!overlay || !msgEl || !okBtn) {
            console.log("Dialog fallback:", current.message);
            isDialogOpen = false;
            current.resolve(current.type === "prompt" ? (current.defaultValue ?? null) : true);
            return;
        }

        const isConfirm = current.type === "confirm";
        const isPrompt = current.type === "prompt";
        const lang = window.currentLang === "nl" ? "nl" : (window.currentLang === "en" ? "en" : "de");

        if (iconEl) iconEl.textContent = detectIcon(current.message, isConfirm || isPrompt);
        if (titleEl) titleEl.textContent = current.title || detectTitle(current.message, isConfirm, isPrompt);
        msgEl.textContent = current.message;

        if (inputEl) {
            if (isPrompt) {
                inputEl.style.display = "block";
                inputEl.value = current.defaultValue || "";
                inputEl.placeholder = current.placeholder || "";
            } else {
                inputEl.style.display = "none";
                inputEl.value = "";
            }
        }

        if (isConfirm || isPrompt) {
            if (cancelBtn) {
                cancelBtn.style.display = "block";
                cancelBtn.textContent = lang === "en" ? "Cancel" : lang === "nl" ? "Annuleren" : "Abbrechen";
            }
            okBtn.textContent = isPrompt
                ? (lang === "en" ? "Submit" : lang === "nl" ? "Bevestigen" : "OK")
                : (lang === "en" ? "Confirm" : lang === "nl" ? "Bevestigen" : "Bestätigen");
            okBtn.className = "wop-dialog-btn wop-dialog-btn-primary";
        } else {
            if (cancelBtn) cancelBtn.style.display = "none";
            okBtn.textContent = lang === "en" ? "OK" : lang === "nl" ? "Begrepen" : "Verstanden";
            okBtn.className = "wop-dialog-btn wop-dialog-btn-primary";
        }

        overlay.style.display = "flex";
        overlay.classList.add("active");
        overlay.setAttribute("aria-hidden", "false");

        const cleanup = (accepted) => {
            const promptVal = isPrompt ? (accepted ? (inputEl ? inputEl.value : "") : null) : accepted;
            if (inputEl) inputEl.style.display = "none";
            overlay.classList.remove("active");
            overlay.setAttribute("aria-hidden", "true");
            overlay.style.display = "none";
            okBtn.onclick = null;
            if (cancelBtn) cancelBtn.onclick = null;
            document.removeEventListener("keydown", keyHandler);
            isDialogOpen = false;
            current.resolve(promptVal);
            setTimeout(processNextDialog, 80);
        };

        const keyHandler = (e) => {
            if (e.key === "Escape") {
                cleanup(false);
            } else if (e.key === "Enter") {
                e.preventDefault();
                cleanup(true);
            }
        };

        okBtn.onclick = () => cleanup(true);
        if (cancelBtn) cancelBtn.onclick = () => cleanup(false);
        document.addEventListener("keydown", keyHandler);
        if (isPrompt && inputEl) {
            setTimeout(() => {
                try {
                    inputEl.focus();
                    inputEl.select();
                } catch (_) {}
            }, 30);
        } else {
            okBtn.focus();
        }
    }
})();

