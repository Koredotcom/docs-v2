(function () {
  'use strict';

  var SCRIPT_SRC = 'https://agents.kore.ai/api/sdk/embed/script';
  var ALLOWED_HOME_PATH = '/home';
  var AGENT_PLATFORM_PATH = '/agent-platform';
  var EXCLUDED_PATHS = ['/agent-platform/v1', '/ai-for-service'];

  var WIDGET_ATTRS = {
    'project-id': '01a2641d-2640-7098-978b-8520ebaf1b12',
    'api-key': 'pk_95a8016063bfc598e9bd899d098a52fb8ea641cdffa908d6',
    'endpoint': 'https://agents.kore.ai',
    'channel-id': '01a27503-8c79-7f07-b136-0bb2954d4a22',
    'client-session-identifier': 'true',
    'chat-enabled': 'true',
    'voice-enabled': 'false',
    'mode': 'chat',
    'position': 'bottom-right',
    'placeholder': 'Ask a question'
  };

  var INSTALL_MARKER = '__artemisDocProductionWidgetInstallerLoaded';
  if (window[INSTALL_MARKER]) return;
  window[INSTALL_MARKER] = true;

  var widgetEl = null;
  var sdkScriptPromise = null;

  function normalizePath(pathname) {
    return pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  }

  function isPathOrDescendant(pathname, basePath) {
    return pathname === basePath || pathname.indexOf(basePath + '/') === 0;
  }

  function isWidgetPage() {
    var pathname = normalizePath(window.location.pathname);
    for (var i = 0; i < EXCLUDED_PATHS.length; i += 1) {
      if (isPathOrDescendant(pathname, EXCLUDED_PATHS[i])) return false;
    }
    return pathname === ALLOWED_HOME_PATH ||
      isPathOrDescendant(pathname, AGENT_PLATFORM_PATH);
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
      script.dataset.artemisDocsSdk = 'production';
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
    if (!document.body || !isWidgetPage()) return;

    loadSdkOnce().then(function () {
      if (!document.body || !isWidgetPage()) return;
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
    if (isWidgetPage()) mountWidget();
    else unmountWidget();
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
