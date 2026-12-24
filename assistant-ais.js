(() => {
  const projectId = "01a25526-dc2f-78a8-b7f9-7a4e585d8933";
  const apiKey = "pk_5f8c6f7c6db98d2de198b88072e49aa9475d1e907b1628d5";
  const channelId = "01a25ef4-a68a-7a0a-8a3b-697e81bbe1c1";
  const configurations = {
    "koreai-ai-for-service-dev.mintlify.app": {
      apiKey,
      endpoint: "https://agents-staging.kore.ai",
      channelId,
    },
     /*
    "docs.kore.ai": {
      apiKey,
      endpoint: "https://agents-staging.kore.ai",
      channelId,
    },
    */
  };

  const config = configurations[window.location.hostname.toLowerCase()];
  if (!config) return;

  const widgetId = "docs-ai-assistant";
  const sdkScriptId = "docs-ai-assistant-artemis-sdk";
  const routeChangeEvent = "docs-ai-assistant-route-change";
  const stateKey = "__KORE_ARTEMIS_DOCS_ASSISTANT__";

  function isAiForServicePage() {
    return window.location.pathname === "/ai-for-service" ||
      window.location.pathname.startsWith("/ai-for-service/");
  }

  function mountWidget() {
    if (!isAiForServicePage() || document.getElementById(widgetId)) return;

    const widget = document.createElement("agent-widget");
    widget.id = widgetId;
    const attributes = {
      "project-id": projectId,
      "api-key": config.apiKey,
      endpoint: config.endpoint,
      "channel-id": config.channelId,
      "client-session-identifier": "true",
      "chat-enabled": "true",
      "voice-enabled": "false",
      mode: "chat",
      position: "bottom-right",
      placeholder: "Ask a question",
    };

    for (const [name, value] of Object.entries(attributes)) {
      widget.setAttribute(name, value);
    }
    document.body.append(widget);
  }

  function loadSdk() {
    if (window.customElements?.get("agent-widget")) {
      mountWidget();
      return;
    }

    const existingScript = document.getElementById(sdkScriptId);
    if (existingScript) {
      existingScript.addEventListener("load", mountWidget, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.id = sdkScriptId;
    script.src = config.endpoint + "/api/sdk/embed/script";
    script.async = true;
    script.addEventListener("load", mountWidget, { once: true });
    script.addEventListener("error", () => {
      console.error("Documentation assistant: Artemis Web SDK failed to load.");
    }, { once: true });
    document.head.append(script);
  }

  function updateVisibility() {
    if (!document.body) {
      document.addEventListener("DOMContentLoaded", updateVisibility, { once: true });
      return;
    }

    if (!isAiForServicePage()) {
      document.getElementById(widgetId)?.remove();
      return;
    }
    loadSdk();
  }

  if (window[stateKey]) {
    window[stateKey].updateVisibility();
    return;
  }

  window[stateKey] = { updateVisibility };

  for (const method of ["pushState", "replaceState"]) {
    const original = window.history[method];
    if (typeof original !== "function") continue;
    window.history[method] = function (...args) {
      const result = original.apply(this, args);
      window.dispatchEvent(new Event(routeChangeEvent));
      return result;
    };
  }

  window.addEventListener(routeChangeEvent, updateVisibility);
  window.addEventListener("popstate", updateVisibility);
  window.addEventListener("hashchange", updateVisibility);
  updateVisibility();
})();
