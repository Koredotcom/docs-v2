(function () {
  'use strict';

  var WIDGET_PATH_PREFIX = '/agent-platform';
  var SCRIPT_SRC = 'https://agents.kore.ai/api/sdk/embed/script';
  var WIDGET_ATTRS = {
    'project-id': '01a255db-512b-7c1a-aac9-0b976e9a9890',
    'api-key': 'pk_a9a6d967c715a1ac9eda78e002d1fbabebff0d23658697af',
    'endpoint': 'https://agents.kore.ai',
    'channel-id': '01a25600-23e4-7a01-b4e2-f60c7088d677',
    'client-session-identifier': 'true',
    'chat-enabled': 'true',
    'voice-enabled': 'false',
    'mode': 'chat',
    'position': 'bottom-right'
  };

  var INSTALL_MARKER = '__artemisDocsWidgetInstallerLoaded';
  if (window[INSTALL_MARKER]) return;
  window[INSTALL_MARKER] = true;

  var widgetEl = null;
  var sdkScriptPromise = null;

  function isAgentPlatformPage() {
    var pathname = window.location.pathname;
    return pathname === WIDGET_PATH_PREFIX ||
      pathname.indexOf(WIDGET_PATH_PREFIX + '/') === 0;
  }

  function loadSdkOnce() {
    if (window.customElements && window.customElements.get('agent-widget')) {
      return Promise.resolve();
    }
    if (sdkScriptPromise) return sdkScriptPromise;

    sdkScriptPromise = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = SCRIPT_SRC;
      script.async = true;
      script.dataset.artemisDocsSdk = 'true';
      script.onload = resolve;
      script.onerror = function () {
        script.remove();
        sdkScriptPromise = null;
        reject(new Error('Unable to load the Kore.ai Web SDK.'));
      };
      document.head.appendChild(script);
    });

    return sdkScriptPromise;
  }

  function mountWidget() {
    if (widgetEl && widgetEl.isConnected) return;
    if (!document.body || !isAgentPlatformPage()) return;

    loadSdkOnce().then(function () {
      // Navigation may have changed while the SDK script was loading.
      if (!document.body || !isAgentPlatformPage()) return;
      if (widgetEl && widgetEl.isConnected) return;

      widgetEl = document.createElement('agent-widget');
      Object.keys(WIDGET_ATTRS).forEach(function (key) {
        widgetEl.setAttribute(key, WIDGET_ATTRS[key]);
      });
      document.body.appendChild(widgetEl);
    }).catch(function (error) {
      console.error(error);
    });
  }

  function unmountWidget() {
    if (!widgetEl) return;
    widgetEl.remove();
    widgetEl = null;
  }

  function syncWidget() {
    if (isAgentPlatformPage()) {
      mountWidget();
    } else {
      unmountWidget();
    }
  }

  function start() {
    syncWidget();

    if (!history.__artemisDocsWidgetHooksInstalled) {
      history.__artemisDocsWidgetHooksInstalled = true;

      var originalPushState = history.pushState;
      var originalReplaceState = history.replaceState;

      history.pushState = function () {
        var result = originalPushState.apply(this, arguments);
        syncWidget();
        return result;
      };

      history.replaceState = function () {
        var result = originalReplaceState.apply(this, arguments);
        syncWidget();
        return result;
      };
    }

    window.addEventListener('popstate', syncWidget);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
