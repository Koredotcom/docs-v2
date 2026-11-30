(() => {
  const projectId = "01a21ca7-723d-7555-9fbf-065628f06771";
  const configurations = {
    localhost: {
      apiKey: "pk_4c3d554c96c50ce7e6fbc208d77827584387e7b305778179",
      endpoint: "https://agents-staging.kore.ai",
      channelId: "01a22bda-1e2d-7a81-b9f5-2a525b979258",
    },
    "koreai-ai-for-service-dev.mintlify.app": {
      apiKey: "pk_e41b7b7a829fa4a85f33bb25d3c04ece3e442b016b0d5cf9",
      endpoint: "https://agents-staging.kore.ai",
      channelId: "01a22bae-4bf0-7009-a98b-5a7c9b5815d0",
    },
  };

  const config = configurations[window.location.hostname.toLowerCase()];
  if (!config) return;

  const widgetId = "docs-ai-assistant";
  const sdkScriptId = "docs-ai-assistant-artemis-sdk";
  const routeChangeEvent = "docs-ai-assistant-route-change";
  const stateKey = "__KORE_ARTEMIS_DOCS_ASSISTANT__";

  function isAiForServicePage() {
    return /^\/ai-for-service(?:\/|$)/.test(window.location.pathname);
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
      "voice-enabled": "true",
      mode: "unified",
      position: "bottom-right",
      placeholder: "What would you like to know?",
      "vad-script-url": config.endpoint + "/api/sdk/assets/vad-web/bundle.min.js",
      "onnx-runtime-script-url": config.endpoint + "/api/sdk/assets/onnxruntime-web/ort.wasm.min.js",
      "vad-base-asset-path": config.endpoint + "/api/sdk/assets/vad-web/",
      "onnx-wasm-base-path": config.endpoint + "/api/sdk/assets/onnxruntime-web/",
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
