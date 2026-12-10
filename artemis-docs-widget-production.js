(function () {
  'use strict';

  var ALLOWED_HOSTS = ['docs.kore.ai', 'koreai.mintlify.app', 'koreai.mintlify.site'];
  var WIDGET_PATH_PREFIX = '/agent-platform';
  var SCRIPT_SRC = 'https://agents.kore.ai/api/sdk/embed/script';
  var WIDGET_ATTRS = {
    'project-id': '01a255db-512b-7c1a-aac9-0b976e9a9890',
    'api-key': 'pk_ff75ffad7cf76a626f873978df04746ef662b04216fd1e2f',
    'endpoint': 'https://agents.kore.ai',
    'channel-id': '01a25a30-d014-76bd-a7cc-bdc02526adf2',
    'client-session-identifier': 'true',
    'chat-enabled': 'true',
    'voice-enabled': 'false',
    'mode': 'chat',
    'position': 'bottom-right'
  };

  var widgetEl = null;
  var scriptPromise = null;

  function isAllowedPage() {
    var hostAllowed = ALLOWED_HOSTS.indexOf(window.location.hostname) !== -1;
    var path = window.location.pathname;
    var agentPlatformPathAllowed = path === WIDGET_PATH_PREFIX || path.indexOf(WIDGET_PATH_PREFIX + '/') === 0;
    var docsHomePathAllowed = window.location.hostname === 'docs.kore.ai' && (path === '/home' || path === '/home/');
    var pathAllowed = agentPlatformPathAllowed || docsHomePathAllowed;
    return hostAllowed && pathAllowed;
  }

  function loadSdk() {
    if (window.customElements && window.customElements.get('agent-widget')) {
      return Promise.resolve();
    }

    if (scriptPromise) return scriptPromise;

    scriptPromise = new Promise(function (resolve, reject) {
      var script = document.querySelector('script[data-artemis-docs-sdk="production"]');
      if (script) {
        if (window.customElements && window.customElements.get('agent-widget')) {
          resolve();
          return;
        }
        script.addEventListener('load', resolve, { once: true });
        script.addEventListener('error', function () {
          scriptPromise = null;
          reject(new Error('Could not load the Artemis docs chat SDK.'));
        }, { once: true });
        return;
      }

      script = document.createElement('script');
      script.src = SCRIPT_SRC;
      script.defer = true;
      script.setAttribute('data-artemis-docs-sdk', 'production');
      script.addEventListener('load', resolve, { once: true });
      script.addEventListener('error', function () {
        scriptPromise = null;
        reject(new Error('Could not load the Artemis docs chat SDK.'));
      }, { once: true });
      document.head.appendChild(script);
    });

    return scriptPromise;
  }

  function mountWidget() {
    if (!isAllowedPage() || widgetEl || document.querySelector('agent-widget[data-artemis-docs="production"]')) {
      return;
    }

    loadSdk().then(function () {
      if (!isAllowedPage() || widgetEl) return;
      widgetEl = document.createElement('agent-widget');
      Object.keys(WIDGET_ATTRS).forEach(function (key) {
        widgetEl.setAttribute(key, WIDGET_ATTRS[key]);
      });
      widgetEl.setAttribute('data-artemis-docs', 'production');
      document.body.appendChild(widgetEl);
    }).catch(function (error) {
      console.error(error);
    });
  }

  function unmountWidget() {
    var existing = widgetEl || document.querySelector('agent-widget[data-artemis-docs="production"]');
    if (existing) existing.remove();
    widgetEl = null;
  }

  function syncWidget() {
    if (isAllowedPage()) mountWidget();
    else unmountWidget();
  }

  function installNavigationHooks() {
    if (window.__artemisDocsProductionWidgetNavigationHooked) return;
    window.__artemisDocsProductionWidgetNavigationHooked = true;

    ['pushState', 'replaceState'].forEach(function (method) {
      var original = history[method];
      history[method] = function () {
        var result = original.apply(this, arguments);
        syncWidget();
        return result;
      };
    });
    window.addEventListener('popstate', syncWidget);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncWidget, { once: true });
  } else {
    syncWidget();
  }
  installNavigationHooks();
})();
