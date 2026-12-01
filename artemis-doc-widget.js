(function () {
  var WIDGET_PATH_PREFIX = '/agent-platform';
  var SCRIPT_SRC = 'https://agents-staging.kore.ai/api/sdk/embed/script';

  var WIDGET_ATTRS = {
    'project-id': '01a22ca3-4d28-7521-8618-772241f7e828',
    'api-key': 'pk_c7a3519747305cd392e9d347fe685d5082e60445c39473f8',
    'endpoint': 'https://agents-staging.kore.ai',
    'channel-id': '01a22cb4-47c7-7dfd-847a-e59b30cd787b',
    'client-session-identifier': 'true',
    'chat-enabled': 'true',
    'voice-enabled': 'false',
    'mode': 'chat',
    'position': 'bottom-right'
  };

  var scriptLoaded = false;
  var widgetEl = null;

  function loadScriptOnce() {
    if (scriptLoaded) return;

    var script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.defer = true;
    document.head.appendChild(script);
    scriptLoaded = true;
  }

  function mountWidget() {
    if (widgetEl) return;

    loadScriptOnce();
    widgetEl = document.createElement('agent-widget');

    Object.keys(WIDGET_ATTRS).forEach(function (key) {
      widgetEl.setAttribute(key, WIDGET_ATTRS[key]);
    });

    document.body.appendChild(widgetEl);
  }

  function unmountWidget() {
    if (!widgetEl) return;

    widgetEl.remove();
    widgetEl = null;
  }

  function syncWidget() {
    var pathname = window.location.pathname;
    var isAgentPlatformPage =
      pathname === WIDGET_PATH_PREFIX ||
      pathname.startsWith(WIDGET_PATH_PREFIX + '/');

    if (isAgentPlatformPage) {
      mountWidget();
    } else {
      unmountWidget();
    }
  }

  syncWidget();

  var originalPushState = history.pushState;
  var originalReplaceState = history.replaceState;

  history.pushState = function () {
    originalPushState.apply(this, arguments);
    syncWidget();
  };

  history.replaceState = function () {
    originalReplaceState.apply(this, arguments);
    syncWidget();
  };

  window.addEventListener('popstate', syncWidget);
})();
